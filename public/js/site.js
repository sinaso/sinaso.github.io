const prose = document.querySelector(".prose");
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

// Click-to-enlarge image, on pages that have one.
const popup = document.querySelector("#popup-image");
if (popup) {
  const toggle = (open) => popup.classList.toggle("open", open);
  document.querySelector('a[href="#popup-image"]')?.addEventListener("click", (e) => { e.preventDefault(); toggle(true); });
  popup.addEventListener("click", (e) => { e.preventDefault(); if (!e.target.closest("img")) toggle(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") toggle(false); });
}

// Show a diagram at its natural size in a scrollable overlay.
function enlarge(svg) {
  const dialog = document.createElement("dialog");
  dialog.className = "zoom";
  const copy = svg.cloneNode(true);
  copy.setAttribute("width", svg.viewBox.baseVal.width);
  copy.setAttribute("height", svg.viewBox.baseVal.height);
  dialog.append(copy);
  dialog.addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => dialog.remove());
  document.body.append(dialog);
  dialog.showModal();
}

// Draw Mermaid diagrams; the library loads only on pages that need it.
const diagrams = [...document.querySelectorAll(".language-mermaid")].map((el) => el.closest("pre") || el);
if (diagrams.length) {
  import("https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.esm.min.mjs").then(async ({ default: mermaid }) => {
    await document.fonts.ready;
    mermaid.initialize({
      startOnLoad: false,
      theme: "base",
      themeVariables: {
        fontFamily: "Hanken Grotesk, Arial, sans-serif",
        primaryColor: "#ffffff", primaryTextColor: "#141413", primaryBorderColor: "#b0aea5",
        lineColor: "#73726c", clusterBkg: "#f0eee6", clusterBorder: "#dedcd1", edgeLabelBackground: "#faf9f5",
      },
    });
    for (const [i, block] of diagrams.entries()) {
      const { svg } = await mermaid.render("diagram-" + i, block.textContent);
      const figure = document.createElement("div");
      figure.className = "diagram";
      figure.innerHTML = svg;
      figure.tabIndex = 0;
      figure.setAttribute("role", "button");
      figure.setAttribute("aria-label", "Enlarge diagram");
      figure.addEventListener("click", () => enlarge(figure.querySelector("svg")));
      figure.addEventListener("keydown", (e) => { if (e.key === "Enter") enlarge(figure.querySelector("svg")); });
      block.replaceWith(figure);
    }
  }).catch((e) => console.warn("Diagram left as text:", e));
}

// Contents list, for posts with several sections.
const contents = document.querySelector(".contents");
const sections = prose ? [...prose.querySelectorAll("h2[id]")] : [];
if (contents && sections.length > 3) {
  const list = contents.querySelector("ol");
  for (const h of sections) {
    const item = document.createElement("li");
    const link = document.createElement("a");
    link.href = "#" + h.id;
    link.textContent = h.textContent;
    item.append(link);
    list.append(item);
  }
  contents.hidden = false;
}

// Fade items in as they scroll into view.
const reveals = document.querySelectorAll(".reveal");
if (calm || !("IntersectionObserver" in window)) {
  reveals.forEach((el) => el.classList.add("seen"));
} else {
  const watcher = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add("seen"); watcher.unobserve(e.target); }
  }, { rootMargin: "0px 0px -8% 0px" });
  reveals.forEach((el) => watcher.observe(el));
}

// Reading progress, and the current section in the contents list.
const progress = document.querySelector(".progress");
if (progress && prose) {
  if (matchMedia("(min-width: 64rem)").matches) contents.open = true;
  const links = [...contents.querySelectorAll("a")];
  let queued = false;
  const update = () => {
    queued = false;
    const box = prose.getBoundingClientRect();
    const done = (innerHeight - box.top) / box.height;
    progress.style.transform = "scaleX(" + Math.min(1, Math.max(0, done)) + ")";
    if (!links.length) return;
    const passed = sections.filter((h) => h.getBoundingClientRect().top < 140).length;
    links.forEach((a, i) => a.classList.toggle("current", i === Math.max(0, passed - 1)));
  };
  addEventListener("scroll", () => { if (!queued) { queued = true; requestAnimationFrame(update); } }, { passive: true });
  addEventListener("resize", update);
  update();
}

// Copy buttons on code blocks.
for (const block of document.querySelectorAll(".prose .highlighter-rouge:not(.language-mermaid)")) {
  const code = block.querySelector("pre code");
  if (!code) continue;
  const button = document.createElement("button");
  button.type = "button";
  button.className = "copy";
  button.textContent = "Copy";
  button.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(code.textContent); button.textContent = "Copied"; }
    catch { button.textContent = "Failed"; }
    setTimeout(() => (button.textContent = "Copy"), 1600);
  });
  block.append(button);
}
