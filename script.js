const navLinks = [...document.querySelectorAll(".topbar nav a")];
const capsules = [...document.querySelectorAll(".word-pill")];
const openRevealIds = new Set();
const progress = document.querySelector("#progress");

function updateProgress() {
  if (!progress || capsules.length === 0) return;
  const openedCount = capsules.filter((capsule) => capsule.getAttribute("aria-pressed") === "true").length;
  progress.textContent = `${openedCount}/${capsules.length}`;
}

updateProgress();

function refreshRevealStyles() {
  for (const item of document.querySelectorAll("[data-reveal]")) {
    const isRevealed = item.dataset.reveal.split(/\s+/).some((id) => openRevealIds.has(id));
    item.classList.toggle("is-revealed", isRevealed);
    if (item.matches(".word-pill")) {
      item.disabled = !item.classList.contains("is-visible") && !isRevealed;
    }
  }
}

refreshRevealStyles();

function setRevealState(revealId, isOpen, visited = new Set()) {
  if (visited.has(revealId)) return;
  visited.add(revealId);

  const revealedItems = document.querySelectorAll(`[data-reveal~="${revealId}"]`);

  if (isOpen) {
    openRevealIds.add(revealId);
  } else {
    openRevealIds.delete(revealId);
    for (const item of revealedItems) {
      item.classList.remove("is-hovered");
      if (item.matches(".word-pill")) {
        item.setAttribute("aria-pressed", "false");
        if (item.dataset.revealTarget) setRevealState(item.dataset.revealTarget, false, visited);
      }
    }
  }

  refreshRevealStyles();
}

function updateCurrentNav() {
  const currentHash = window.location.hash || "#top";

  for (const link of navLinks) {
    if (link.getAttribute("href") === currentHash) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  }
}

function scrambleNavLabel(link, onComplete) {
  if (link.dataset.scrambling === "true") return;

  const original = link.getAttribute("aria-label") || link.textContent;
  const letters = Array.from(original);
  const glyphs = "*#%@!?+";
  const resolveOrder = letters.map((_, index) => index).sort(() => Math.random() - 0.5);
  const resolved = new Set();
  let step = 0;
  link.dataset.scrambling = "true";

  const renderScrambled = () => letters.map((letter, index) => {
    if (letter === " " || resolved.has(index)) return letter;
    return glyphs[Math.floor(Math.random() * glyphs.length)];
  }).join("");

  link.textContent = renderScrambled();
  const timer = window.setInterval(() => {
    resolved.add(resolveOrder[step]);
    step += 1;
    link.textContent = renderScrambled();

    if (step === resolveOrder.length) {
      window.clearInterval(timer);
      link.textContent = original;
      delete link.dataset.scrambling;
      if (onComplete) onComplete();
    }
  }, 70);
}

function isHomePage() {
  return window.location.pathname.endsWith("/index.html") || window.location.pathname.endsWith("/");
}

function openXCapsule() {
  const xCapsule = capsules.find((capsule) => capsule.dataset.revealTarget === "x");
  if (xCapsule && xCapsule.getAttribute("aria-pressed") !== "true") {
    xCapsule.setAttribute("aria-pressed", "true");
    setRevealState("x", true);
    updateProgress();
  }

}

for (const link of navLinks) {
  link.addEventListener("click", (event) => {
    if (link.dataset.action === "about-scramble") {
      event.preventDefault();
      if (isHomePage()) {
        openXCapsule();
        scrambleNavLabel(link);
      } else {
        scrambleNavLabel(link, () => {
          window.location.href = link.href;
        });
      }
      return;
    }

    for (const candidate of navLinks) candidate.removeAttribute("aria-current");
    link.setAttribute("aria-current", "page");
  });
}

if (new URLSearchParams(window.location.search).has("fromAbout")) {
  openXCapsule();
  const cleanUrl = new URL(window.location.href);
  cleanUrl.searchParams.delete("fromAbout");
  window.history.replaceState(window.history.state, "", `${cleanUrl.pathname}${cleanUrl.search}${cleanUrl.hash}`);
}

window.addEventListener("hashchange", updateCurrentNav);
updateCurrentNav();

for (const capsule of capsules) {
  const setRevealHover = (isHovered) => {
    if (!capsule.classList.contains("is-visible") && !capsule.classList.contains("is-revealed")) return;

    const revealId = capsule.dataset.revealTarget;
    if (!revealId) return;

    const highlightReveal = isHovered && capsule.getAttribute("aria-pressed") === "true";
    document.querySelectorAll(`[data-reveal~="${revealId}"]`).forEach((item) => {
      item.classList.toggle("is-hovered", highlightReveal);
    });
  };

  capsule.addEventListener("pointerenter", () => setRevealHover(true));
  capsule.addEventListener("pointerleave", () => setRevealHover(false));

  capsule.addEventListener("click", () => {
    if (capsule.disabled || (!capsule.classList.contains("is-visible") && !capsule.classList.contains("is-revealed"))) return;

    const wasSelected = capsule.getAttribute("aria-pressed") === "true";
    capsule.setAttribute("aria-pressed", String(!wasSelected));

    const revealId = capsule.dataset.revealTarget;
    if (revealId) setRevealState(revealId, !wasSelected);

    setRevealHover(capsule.matches(":hover"));
    updateProgress();
  });
}
