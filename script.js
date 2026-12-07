const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");

function addScrollProgress() {
  const bar = document.createElement("div");
  bar.className = "scroll-progress";
  bar.setAttribute("aria-hidden", "true");
  document.body.append(bar);

  let frame = 0;
  function update() {
    const page = document.scrollingElement;
    const distance = page.scrollHeight - page.clientHeight;
    bar.hidden = distance < 160;
    const progress = distance > 0 ? Math.min(1, Math.max(0, page.scrollTop / distance)) : 0;
    bar.style.transform = `scaleX(${progress})`;
    frame = 0;
  }

  function scheduleUpdate() {
    if (!frame) frame = requestAnimationFrame(update);
  }

  window.addEventListener("scroll", scheduleUpdate, { passive: true });
  window.addEventListener("resize", scheduleUpdate);
  window.addEventListener("load", scheduleUpdate);
  if ("ResizeObserver" in window) {
    new ResizeObserver(scheduleUpdate).observe(document.body);
  }
  update();
}

function addLightbox() {
  const links = Array.from(document.querySelectorAll(".project-detail a:has(img), [data-lightbox-gallery] a:has(img)"));
  if (!links.length || typeof HTMLDialogElement === "undefined" ||
      !("showModal" in HTMLDialogElement.prototype)) return;

  const dialog = document.createElement("dialog");
  dialog.className = "image-lightbox";
  dialog.setAttribute("aria-label", "Enlarged image");
  const close = document.createElement("button");
  close.type = "button";
  close.className = "button";
  close.textContent = "Close";
  close.autofocus = true;
  const image = document.createElement("img");
  const toolbar = document.createElement("div");
  toolbar.className = "image-lightbox-controls";
  const caption = document.createElement("p");
  caption.className = "image-lightbox-caption muted";
  caption.setAttribute("aria-live", "polite");
  const previous = document.createElement("button");
  const next = document.createElement("button");
  for (const [button, title] of [[previous, "Previous"], [next, "Next"]]) {
    button.type = "button";
    button.className = "button";
    button.textContent = title;
    toolbar.append(button);
  }
  dialog.append(close, toolbar, image, caption);
  document.body.append(dialog);

  let opener;
  let gallery = [];
  let current = 0;

  function showImage(index) {
    current = (index + gallery.length) % gallery.length;
    const link = gallery[current];
    image.alt = link.querySelector("img").alt;
    image.src = link.href;
    const text = link.closest("figure")?.querySelector("figcaption")?.textContent.trim();
    caption.hidden = gallery.length < 2 || !text;
    caption.textContent = caption.hidden ? "" : `${current + 1} / ${gallery.length} · ${text}`;
    toolbar.hidden = gallery.length < 2;
  }

  links.forEach(link => {
    link.setAttribute("aria-haspopup", "dialog");
    link.addEventListener("click", event => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      opener = link;
      const group = link.closest("[data-lightbox-gallery]");
      gallery = group ? links.filter(item => item.closest("[data-lightbox-gallery]") === group) : [link];
      showImage(gallery.indexOf(link));
      dialog.showModal();
    });
  });

  close.addEventListener("click", () => dialog.close());
  previous.addEventListener("click", () => showImage(current - 1));
  next.addEventListener("click", () => showImage(current + 1));
  dialog.addEventListener("keydown", event => {
    if (gallery.length < 2 || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    showImage(current + (event.key === "ArrowLeft" ? -1 : 1));
  });
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
  dialog.addEventListener("close", () => opener?.focus());
}

function rotateSubtitle(subtitle) {
  if (!subtitle) return;
  const phrases = [
    "Computer Science Student",
    "Data Enthusiast",
    "Always Learning"
  ];
  let phrase = 0;
  let length = phrases[0].length;
  let deleting = true;
  let timer;

  function type() {
    length += deleting ? -1 : 1;
    if (length === 0 && deleting) {
      phrase = (phrase + 1) % phrases.length;
      deleting = false;
    }
    subtitle.textContent = phrases[phrase].slice(0, length);

    if (length === phrases[phrase].length) {
      deleting = true;
      timer = setTimeout(type, 2200);
    } else {
      timer = setTimeout(type, deleting ? 35 : 65);
    }
  }

  timer = setTimeout(type, 2200);
  motionPreference.addEventListener("change", () => {
    if (!motionPreference.matches) return;
    clearTimeout(timer);
    subtitle.textContent = phrases[0];
  });
}

function countMetric(metric) {
  const finalText = metric.textContent.trim();
  const parts = finalText.match(/^([\d,]+)(\+| Pages)$/);
  if (!parts) return;

  const target = Number(parts[1].replaceAll(",", ""));
  const formatter = new Intl.NumberFormat("en-US");
  const accessibleValue = document.createElement("span");
  accessibleValue.className = "visually-hidden";
  accessibleValue.textContent = finalText;
  const animatedValue = document.createElement("span");
  animatedValue.setAttribute("aria-hidden", "true");
  metric.replaceChildren(accessibleValue, animatedValue);
  const start = performance.now();

  function update(now) {
    const progress = Math.min(1, (now - start) / 800);
    if (motionPreference.matches || progress === 1) {
      metric.textContent = finalText;
      return;
    }
    const value = Math.floor(target * (1 - (1 - progress) ** 3));
    animatedValue.textContent = parts[2] === " Pages" && value === 1
      ? "1 Page"
      : formatter.format(value) + parts[2];
    requestAnimationFrame(update);
  }

  update(start);
}

function observeContent() {
  if (!("IntersectionObserver" in window)) return;
  const observer = new IntersectionObserver(entries => {
    entries.forEach(({ target, isIntersecting }) => {
      if (!isIntersecting) return;
      observer.unobserve(target);
      if (motionPreference.matches) return;
      if (target.classList.contains("project-metrics")) {
        target.querySelectorAll("dd").forEach(countMetric);
      } else {
        target.classList.add("scroll-arrival");
      }
    });
  });

  document.querySelectorAll(
    "#technical-skills, #interactive-terminal, .datathon-gallery, .project-detail > section, .project-detail > aside, .project-metrics"
  ).forEach(element => observer.observe(element));
}

function addTerminal() {
  const terminal = document.querySelector(".terminal");
  if (!terminal) return;

  const form = terminal.querySelector(".terminal-form");
  const input = form.querySelector("input");
  const output = terminal.querySelector(".terminal-output");
  const shortcuts = terminal.querySelector(".terminal-shortcuts");
  const history = [];
  let position = 0;
  let draft = "";

  function print(text, className = "") {
    const line = document.createElement("p");
    line.className = className;
    line.textContent = text;
    output.append(line);
    output.scrollTop = output.scrollHeight;
  }

  const read = selector => document.querySelector(selector)?.textContent.trim().replace(/\s+/g, " ");
  const go = url => { window.location.assign(url); };
  const commands = new Map([
    ["help", ["Show available commands", () => {
      print(Array.from(commands, ([name, [description]]) => `${name.padEnd(17)} ${description}`).join("\n"));
    }]],
    ["about", ["Read my introduction", () => print(`${read("#about .intro")}\n${read("#about .muted")}`)]],
    ["whoami", ["Show my profile", () => print([
      read(".footer span"), "Florida State University", "Computer Science · Statistics minor",
      "Incoming Library Data Integration Intern · FSU Libraries · Spring 2027",
      "Interests: Data Analytics, Data Science, and Data Engineering."
    ].join("\n"))]],
    ["skills", ["List skills by category", () => {
      const groups = Array.from(document.querySelectorAll(".skill-group"), group => {
        const tags = Array.from(group.querySelectorAll(".tag"), tag => tag.textContent.trim());
        return `${group.querySelector("h3").textContent.trim()}:\n  ${tags.join(", ")}`;
      });
      print(groups.join("\n\n"));
    }]],
    ["experience", ["Summarize my experience", () => print([
      "Incoming Library Data Integration Intern · Florida State University Libraries · Tallahassee, Florida, USA · Spring 2027\nFocus: data integration, data management, and supporting data-driven library operations.",
      "Revenue Operations Intern · PX Inc. · Panama City, Panama · March–July 2026",
      "Improved CRM infrastructure and data quality through HubSpot workflows, integrations, custom objects, migrations, and validation.",
      "Built internal tools using Python, React, the Slack API, and HubSpot developer tools. Partnered with Business Intelligence on Apache Airflow automations, field mapping, and revenue reporting.",
      "Implemented HubSpot Help Desk, Customer Portal, and compliance workflows. Built the automated 100-point Company Health Score using Python, the HubSpot API, dashboards, and a React app card.",
      "Type 'open experience' for the full entry."
    ].join("\n\n"))]],
    ["projects", ["List portfolio projects", () => print("AI & Data Science Job Market Analysis (2020–2026)\nCompany Data Health Score\nMatchob · GitHub repository\n\nType 'open projects' to view the project cards.")]],
    ["involvement", ["List extracurricular activities", () => print("FEPIMCTI 2026 Datathon · April 2026 · 3rd place\nCollaborated with a multidisciplinary team on a model to predict prolonged ICU stays.")]],
    ["open projects", ["Go to Projects", () => go("projects.html")]],
    ["open experience", ["Go to Experience", () => go("experience.html")]],
    ["open involvement", ["Go to Involvement", () => go("involvement.html")]],
    ["github", ["Open my GitHub profile", () => openProfile("github.com", "GitHub")]],
    ["linkedin", ["Open my LinkedIn profile", () => openProfile("linkedin.com", "LinkedIn")]],
    ["contact", ["Show professional contact details", () => {
      const email = document.querySelector('a[href^="mailto:"]');
      print(email ? email.getAttribute("href").slice(7).split("?")[0] : "No professional email is listed. Type 'resume' to view my résumé.");
    }]],
    ["resume", ["Open my résumé", () => {
      const resume = document.querySelector('#about a[href="resume.pdf"]');
      if (resume) go(resume.href);
      else print("A résumé link hasn’t been configured yet.");
    }]],
    ["clear", ["Clear terminal output", () => output.replaceChildren()]],
    ["ls", ["List portfolio sections", () => print("about  skills  experience  projects  involvement")]],
    ["sudo", ["Request elevated privileges", () => print("Nice try. Recruiter privileges only.")]]
  ]);

  function openProfile(domain, label) {
    const profile = Array.from(document.querySelectorAll("a[data-profile]")).find(link => {
      return link.protocol === "https:" && (link.hostname === domain || link.hostname === `www.${domain}`);
    });
    if (profile) window.open(profile.href, "_blank", "noopener,noreferrer");
    else print(`My ${label} profile hasn’t been configured yet.`);
  }

  function run(value) {
    const original = value.trim();
    if (!original) return;
    const command = original.toLowerCase().replace(/\s+/g, " ");
    history.push(original);
    position = history.length;
    draft = "";
    input.value = "";
    print(`visitor@portfolio:~$ ${original}`, "terminal-command");
    const action = commands.get(command) ?? (command.startsWith("sudo ") ? commands.get("sudo") : null);
    if (action) action[1]();
    else print(`Unknown command: ${original}. Type 'help' to see available commands.`);
  }

  form.addEventListener("submit", event => {
    event.preventDefault();
    run(input.value);
  });
  shortcuts.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (button) run(button.textContent);
  });
  input.addEventListener("keydown", event => {
    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      if (position === history.length) draft = input.value;
      const step = event.key === "ArrowUp" ? -1 : 1;
      position = Math.max(0, Math.min(history.length, position + step));
      input.value = history[position] ?? draft;
    } else if (event.key === "Tab" && !event.shiftKey && input.value.trim()) {
      const prefix = input.value.trimStart().toLowerCase().replace(/\s+/g, " ");
      const matches = Array.from(commands.keys()).filter(command => command.startsWith(prefix));
      if (matches.length === 1 && matches[0] !== prefix) {
        event.preventDefault();
        input.value = matches[0];
      }
    }
  });
  form.hidden = false;
  shortcuts.hidden = false;
}

addTerminal();
addScrollProgress();
addLightbox();
if (!motionPreference.matches) {
  rotateSubtitle(document.querySelector(".hero-subtitle"));
  observeContent();
}
