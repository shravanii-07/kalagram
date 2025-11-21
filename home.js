/* home.js — unified site script
   Replaces previous home.js. Handles:
   - auth & requireLogin (with redirect)
   - skills storage (LS_SKILLS)
   - renderExplore / renderFeed
   - openSkill (with redirect-to-login if needed)
   - membership purchase and demo chat (frontend only)
   - scroll reveal and small UI helpers
*/

/* ---------------- Constants ---------------- */
const LS_LOGGED = "kalagramUser"; // "loggedin"
const LS_SKILLS = "skillshare_skills"; // array of skill objects
const LS_MEMBER = "kalagramMember"; // "premium" or "basic"

/* ----------------- Utilities ----------------- */
function escapeHtml(t) {
  if (!t) return "";
  return t
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

/* ------------- Scroll reveal (keeps your old effect) ------------- */
const sections = document.querySelectorAll("section");
const appearOptions = { threshold: 0.2 };
const appearOnScroll = new IntersectionObserver(function (entries, observer) {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add("show");
    observer.unobserve(entry.target);
  });
}, appearOptions);
sections.forEach((sec) => appearOnScroll.observe(sec));

/* ---------------- Auth helpers ---------------- */
function isLoggedIn() {
  return localStorage.getItem(LS_LOGGED) === "loggedin";
}

function requireLogin(destination) {
  if (!isLoggedIn()) {
    // remember where user wanted to go (destination should be a URL string)
    if (destination) localStorage.setItem("kalagramRedirect", destination);
    window.location.href = "kalagramlogin.html";
    return false;
  }
  return true;
}

/* Logout helper */
function logoutUser() {
  localStorage.removeItem(LS_LOGGED);
  // keep membership for demo? we'll remove membership too to be safe:
  localStorage.removeItem(LS_MEMBER);
  window.location.href = "kalagramlogin.html";
}

/* ---------------- Skills storage ---------------- */
/* Each skill object shape:
  {
    id: "s_123456",
    title: "...",
    subtitle: "...",
    level: "Beginner",
    duration: "4 lessons • 2 hours",
    image: "community.png",
    desc: "...",
    learn: ["a","b"],
    requirements: ["x"],
    creator: { name: "Name", bio: "..." }
  }
*/
function loadSkillsFromStore() {
  try {
    const raw = JSON.parse(localStorage.getItem(LS_SKILLS) || "null");
    if (!raw) {
      // If no skills, seed with examples
      const seed = [
        {
          id: "s1",
          title: "Cooking Basics",
          subtitle: "Home style recipes",
          level: "Beginner",
          duration: "4 lessons",
          image: "community.png",
          desc: "Learn quick Indian home-style recipes.",
          learn: ["Knife safety", "3 staple recipes"],
          requirements: ["Basic utensils"],
          creator: { name: "Priya Sharma", bio: "Home chef" },
        },
        {
          id: "s2",
          title: "Frontend Basics",
          subtitle: "HTML/CSS/JS",
          level: "Beginner",
          duration: "6 lessons",
          image: "community.png",
          desc: "Start building simple websites.",
          learn: ["HTML structure", "CSS layout"],
          requirements: ["Computer"],
          creator: { name: "Rahul Mehta", bio: "Frontend dev" },
        },
      ];
      localStorage.setItem(LS_SKILLS, JSON.stringify(seed));
      return seed;
    }
    return raw;
  } catch (e) {
    const seed = [];
    localStorage.setItem(LS_SKILLS, JSON.stringify(seed));
    return seed;
  }
}

function saveSkillToStore(obj) {
  const arr = loadSkillsFromStore();
  arr.unshift(obj);
  localStorage.setItem(LS_SKILLS, JSON.stringify(arr));
}

/* --- uploads/save for upload page (store creator info) --- */
function saveUploadSkill(obj) {
  // obj: { id, title, subtitle, creatorName, creatorEmail, creatorAvatar, ... }
  const existing = JSON.parse(localStorage.getItem("kalagramUploads") || "[]");
  existing.unshift(obj);
  localStorage.setItem("kalagramUploads", JSON.stringify(existing));

  // also optionally add to global skills store used by explore/skill page
  // (so uploaded skill becomes a full skill object that opens in skill-details)
  const skill = {
    id: obj.id, // use same id
    title: obj.title,
    subtitle: obj.subtitle,
    level: obj.level || "Beginner",
    duration: obj.duration || "",
    image: obj.image || "community.png",
    desc: obj.desc || obj.subtitle || "",
    learn: obj.learn || [],
    requirements: obj.requirements || [],
    creator: {
      name: obj.creatorName || (obj.creatorEmail || "").split("@")[0],
      bio: obj.creatorBio || "",
    },
  };
  // save into LS_SKILLS key used by renderExplore/loadSkillDetails
  const arr = loadSkillsFromStore();
  arr.unshift(skill);
  localStorage.setItem(LS_SKILLS, JSON.stringify(arr));
}

/* --- delete upload by id --- */
function deleteUploadById(id) {
  let uploads = JSON.parse(localStorage.getItem("kalagramUploads") || "[]");
  uploads = uploads.filter((u) => u.id !== id);
  localStorage.setItem("kalagramUploads", JSON.stringify(uploads));

  // also remove from LS_SKILLS if present
  let skills = loadSkillsFromStore();
  skills = skills.filter((s) => s.id !== id);
  localStorage.setItem(LS_SKILLS, JSON.stringify(skills));
}

/* ---------------- Explore / Feed render ---------------- */
function renderExplore() {
  const cont =
    document.getElementById("skillsContainer") ||
    document.getElementById("exploreGrid") ||
    document.getElementById("exploreGridAlt");

  if (!cont) return;

  const skills = loadSkillsFromStore();
  cont.innerHTML = "";

  skills.forEach((s) => {
    const card = document.createElement("div");
    card.className = "card skill-card";

    // ⭐ ADD THESE TWO LINES FOR SEARCH + FILTER ⭐
    card.dataset.title = (s.title || "").toLowerCase();
    card.dataset.category = (s.category || "all").toLowerCase();

    card.dataset.id = s.id;

    card.innerHTML = `
      <img src="${escapeHtml(s.image || "community.png")}" alt="">
      <h4>${escapeHtml(s.title)}</h4>
      <p>${escapeHtml(s.subtitle || s.desc || "")}</p>
      <small style="display:block;margin-top:8px;color:#666">${escapeHtml(
        s.creator?.name || ""
      )}</small>
      <button class="btn" style="margin-top:10px">View Skill</button>
    `;

    card.querySelector("button").onclick = () => openSkill(s.id);
    cont.appendChild(card);
  });
}
function renderExplore() {
  const cont =
    document.getElementById("skillsContainer") ||
    document.getElementById("exploreGrid") ||
    document.getElementById("exploreGridAlt");
  if (!cont) return;

  const skills = loadSkillsFromStore();
  cont.innerHTML = "";

  skills.forEach((s) => {
    const card = document.createElement("div");
    card.className = "card show";
    card.dataset.id = s.id;
    card.dataset.title = (s.title || "").toLowerCase();
    card.dataset.category = s.category || "user";

    card.innerHTML = `
      <img src="${s.image || "community.png"}">
      <h4>${s.title}</h4>
      <p>${s.subtitle || s.desc || ""}</p>

      <div style="margin-top:8px;">
        <button class="btn" onclick="openSkill('${s.id}')">View Skill</button>
        <button class="delete-btn" onclick="deleteFromExplore('${
          s.id
        }')">Delete</button>
      </div>
    `;

    cont.appendChild(card);
  });
}
function deleteFromExplore(id) {
  if (!confirm("Delete this skill?")) return;

  let keys = ["kalagramUploads", "kalagramSkills", "skillshare_skills"];

  keys.forEach((key) => {
    let arr = JSON.parse(localStorage.getItem(key) || "[]");
    arr = arr.filter((s) => s.id != id);
    localStorage.setItem(key, JSON.stringify(arr));
  });

  const el = document.querySelector(`.card[data-id="${id}"]`);
  if (el) el.remove();

  try {
    renderExplore();
  } catch (e) {}
}

/* render feed if feed grid present */
function renderFeed() {
  const cont = document.getElementById("feedGrid");
  if (!cont) return;
  const skills = loadSkillsFromStore();
  cont.innerHTML = "";
  skills.forEach((s) => {
    const d = document.createElement("div");
    d.className = "card";
    d.innerHTML = `<h3>${escapeHtml(
      s.title
    )}</h3><p style="margin:6px 0">${escapeHtml(
      s.creator?.name || ""
    )}</p><small class="tag">${escapeHtml(s.level || "")}</small>`;
    d.onclick = () => openSkill(s.id);
    cont.appendChild(d);
  });
}

/* ---------------- Open a skill (handles login + redirect) ---------------- */
function openSkill(skillId) {
  if (!isLoggedIn()) {
    localStorage.setItem(
      "kalagramRedirect",
      `kalagram-skill.html?id=${skillId}`
    );
    alert("Login required to view this skill. Redirecting to Login.");
    window.location.href = "kalagramlogin.html";
    return;
  }
  window.location.href = `kalagram-skill.html?id=${skillId}`;
}

/* --------------- Skill detail loader (reads from store) --------------- */
function loadSkillDetails() {
  const params = new URLSearchParams(window.location.search);
  const id = params.get("id") || "";
  const skills = loadSkillsFromStore();
  const data = skills.find((s) => s.id === id) || skills[0] || null;

  if (!data) return;

  const titleEl = document.getElementById("skillTitle");
  const subEl = document.getElementById("skillSubtitle");
  const levelEl = document.getElementById("skillLevel");
  const durationEl = document.getElementById("skillDuration");
  const banner = document.getElementById("skillBannerImg");
  const desc = document.getElementById("skillDesc");
  const learnUL = document.getElementById("whatYouLearn");
  const reqUL = document.getElementById("requirements");
  const creatorName = document.getElementById("creatorName");
  const creatorBio = document.getElementById("creatorBio");
  const relatedUL = document.getElementById("relatedSkills");

  if (titleEl) titleEl.innerText = data.title || "";
  if (subEl) subEl.innerText = data.subtitle || "";
  if (levelEl) levelEl.innerText = data.level || "";
  if (durationEl) durationEl.innerText = data.duration || "";
  if (banner && data.image) banner.src = data.image;
  if (desc) desc.innerText = data.desc || "";

  if (learnUL) {
    learnUL.innerHTML = "";
    (data.learn || []).forEach((item) => {
      const li = document.createElement("li");
      li.innerText = item;
      learnUL.appendChild(li);
    });
  }

  if (reqUL) {
    reqUL.innerHTML = "";
    (data.requirements || []).forEach((item) => {
      const li = document.createElement("li");
      li.innerText = item;
      reqUL.appendChild(li);
    });
  }

  if (creatorName) creatorName.innerText = data.creator?.name || "";
  if (creatorBio) creatorBio.innerText = data.creator?.bio || "";

  if (relatedUL) {
    relatedUL.innerHTML = "";
    // show first 3 related by category/title heuristic
    loadSkillsFromStore()
      .slice(0, 5)
      .forEach((s) => {
        if (s.id === data.id) return;
        const li = document.createElement("li");
        li.innerHTML = `<a href="kalagramexplore.html">${escapeHtml(
          s.title
        )}</a>`;
        relatedUL.appendChild(li);
      });
  }
}

if (creatorName) creatorName.innerText = data.creator?.name || "";
if (creatorBio) creatorBio.innerText = data.creator?.bio || "";

const creatorAvatar = document.getElementById("creatorAvatar");
if (creatorAvatar) {
  creatorAvatar.src = data.creator?.avatar || "small-logo.png";
}

/* ---------------- Membership + chat simulation ---------------- */
function openMembershipModal() {
  const modal = document.getElementById("membershipModal");
  if (modal) modal.classList.remove("hidden");
}
function closeMembershipModal() {
  const modal = document.getElementById("membershipModal");
  if (modal) modal.classList.add("hidden");
}
function purchaseMembership(plan) {
  localStorage.setItem(LS_MEMBER, plan);
  alert("Thank you! Membership activated: " + plan);
  closeMembershipModal();
}

/* Chat (frontend only) - stores messages under 'chat_{skillId}' */
function openChatForSkill(skillId) {
  const member = localStorage.getItem(LS_MEMBER);
  if (!isLoggedIn()) {
    alert("Please login to chat.");
    localStorage.setItem(
      "kalagramRedirect",
      `kalagram-skill.html?id=${skillId}`
    );
    window.location.href = "kalagramlogin.html";
    return;
  }
  if (!member || member !== "premium") {
    const ok = confirm(
      "Chat requires Premium membership. Open membership plans?"
    );
    if (ok) openMembershipModal();
    return;
  }

  // Build a simple chat modal (or reuse a modal in your page)
  const messagesKey = `chat_${skillId}`;
  const container = document.createElement("div");
  container.style =
    "position:fixed;right:18px;bottom:18px;width:320px;background:white;border-radius:12px;box-shadow:0 8px 30px rgba(0,0,0,0.2);z-index:9999;padding:12px;";
  container.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;">
      <strong>Chat</strong>
      <button id="closeChatBtn" style="background:transparent;border:none;font-size:18px;cursor:pointer">✕</button>
    </div>
    <div id="chatBody" style="height:220px;overflow:auto;margin-top:10px;border-top:1px solid #eee;padding-top:8px;"></div>
    <div style="display:flex;gap:8px;margin-top:10px;">
      <input id="chatInput" style="flex:1;padding:8px;border-radius:8px;border:1px solid #ddd;">
      <button id="chatSend" class="btn btn-primary">Send</button>
    </div>
  `;
  document.body.appendChild(container);

  const chatBody = container.querySelector("#chatBody");
  const chatInput = container.querySelector("#chatInput");
  const chatSend = container.querySelector("#chatSend");
  container.querySelector("#closeChatBtn").onclick = () => container.remove();

  function loadChat() {
    const msgs = JSON.parse(localStorage.getItem(messagesKey) || "[]");
    chatBody.innerHTML = msgs
      .map(
        (m) =>
          `<div style="margin-bottom:8px"><strong>${escapeHtml(
            m.from
          )}:</strong> ${escapeHtml(m.text)}</div>`
      )
      .join("");
    chatBody.scrollTop = chatBody.scrollHeight;
  }

  chatSend.onclick = () => {
    const val = chatInput.value.trim();
    if (!val) return;
    const msgs = JSON.parse(localStorage.getItem(messagesKey) || "[]");
    msgs.push({ from: "You", text: val, t: Date.now() });
    // add a simple simulated reply
    msgs.push({
      from: "Creator",
      text: "Thanks — will connect soon!",
      t: Date.now() + 1000,
    });
    localStorage.setItem(messagesKey, JSON.stringify(msgs));
    chatInput.value = "";
    loadChat();
  };

  loadChat();
}

/* ---------------- on DOMContentLoaded ---------------- */
document.addEventListener("DOMContentLoaded", function () {
  try {
    renderFeed();
    renderExplore();
    initUpload && initUpload(); // if upload init exists
    // if this is a skill page, call loadSkillDetails
    if (document.getElementById("skillTitle")) loadSkillDetails();
  } catch (e) {
    console.error("home.js init error", e);
  }
});

/* ------------- small helpers for existing page buttons ------------- */
document.getElementById("btnGetStarted")?.addEventListener("click", () => {
  window.location.href = "kalagramlogin.html";
});
document.getElementById("btnExplore")?.addEventListener("click", () => {
  window.location.href = "kalagramexplore.html";
});

/* ---------------- DELETE SKILL FROM STORAGE ---------------- */
function deleteSkillFromStore(id) {
  let all = loadSkillsFromStore();
  all = all.filter((s) => s.id !== id);
  localStorage.setItem("kalagramSkills", JSON.stringify(all));
}

/* For explore + profile UI refresh */
function removeCardById(id) {
  const card = document.querySelector(`.card[data-id="${id}"]`);
  if (card) card.remove();
}
