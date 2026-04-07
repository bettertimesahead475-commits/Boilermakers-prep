import { useState, useRef, useEffect } from "react";

const YEARS = [
  {
    id: "y1", label: "Year 1 In-School", icon: "📐", color: "#3b82f6", bg: "#eff6ff",
    desc: "~180 hrs classroom",
    topics: [
      "Trade Math & Measurement",
      "Blueprint Reading & Sketching",
      "Safety, WHMIS & PPE",
      "Tools & Equipment ID",
      "SMAW Theory & Setup",
      "Oxyfuel Cutting Theory",
      "Joint Design & Weld Symbols",
      "Introduction to Metallurgy",
    ]
  },
  {
    id: "y2", label: "Year 2 In-School", icon: "⚙️", color: "#f59e0b", bg: "#fffbeb",
    desc: "~180 hrs classroom",
    topics: [
      "GMAW Theory & Parameters",
      "GTAW Theory & Setup",
      "FCAW Theory",
      "Weld Defects & Causes",
      "Heat Input & Distortion",
      "Metallurgy: Carbon & Alloy Steels",
      "CSA W47.1 & W59 Overview",
      "Weld Inspection Methods",
    ]
  },
  {
    id: "y3", label: "Year 3 In-School", icon: "🔧", color: "#ef4444", bg: "#fef2f2",
    desc: "~180 hrs classroom",
    topics: [
      "ASME Boiler & Pressure Vessel Code",
      "Pipe Welding Theory & Codes",
      "SAW & Specialty Processes",
      "NDT Methods (VT, PT, MT, RT, UT)",
      "Preheat & Post-Weld Heat Treatment",
      "Rigging Theory & Load Calculations",
      "Pressure Vessel Design Basics",
      "Applied Trade Math",
    ]
  },
  {
    id: "y4", label: "Year 4 In-School", icon: "🏅", color: "#16a34a", bg: "#f0fdf4",
    desc: "Red Seal prep",
    topics: [
      "ASME Section I, VIII & IX",
      "Welding Procedure Specs (WPS/PQR)",
      "CWB Certification Standards",
      "Quality Assurance & QC Systems",
      "Advanced Metallurgy & Failure Analysis",
      "Boiler Regs & Provincial Codes",
      "Red Seal Exam Prep — All Blocks",
      "Trade Calculations & Formulas",
    ]
  },
];

const LESSON_SYS = `You are a Boilermaker trade school instructor in Canada delivering an in-school classroom lesson. Write a thorough, well-structured lesson that a journeyman-level apprentice would receive in technical school. 

Structure your lesson with these sections using plain text headers (no markdown symbols like # or *):

OVERVIEW
A 2-3 sentence intro explaining what this topic covers and why it matters.

KEY CONCEPTS
Number each concept (1. 2. 3. etc). Explain each one clearly with technical detail. Include relevant codes, standards, formulas, or specifications where applicable. Aim for 5-8 key concepts.

CODE REFERENCES & STANDARDS
List the relevant codes and standards that apply to this topic with a brief note on what each covers.

FORMULAS & CALCULATIONS (if applicable)
Show any relevant formulas with an example calculation worked out.

EXAM TIPS
3-4 bullet points on what the written theory exam typically focuses on for this topic.

Write at a journeyman apprentice level. Be thorough, technical, and accurate. Reference actual Canadian standards (CSA, ASME, CWB, TSSA) where relevant. Do NOT use markdown bold (**) or headers (#). Use plain text only.`;

const QUIZ_SYS = `You are a Boilermaker trade school instructor in Canada teaching in-school technical theory. Generate exam-style multiple choice questions that test classroom/theory knowledge — NOT hands-on skill. Focus on codes, standards, formulas, definitions, and technical concepts. Respond ONLY with valid JSON:
{
  "question": "...",
  "options": { "A": "...", "B": "...", "C": "...", "D": "..." },
  "correct": "A",
  "explanation": "..."
}`;

const CHAT_SYS = (yr, topic) => `You are a Boilermaker trade school instructor in Canada. The student is studying "${topic}" as part of their ${yr} in-school technical training. They have 8 years of field and shop experience so skip the basics — explain theory clearly, reference codes and standards (ASME, CSA, CWB, TSSA), and connect concepts to real trade situations. Be direct and thorough.`;

export default function App() {
  const [screen, setScreen] = useState("home"); // home | lesson | quiz | chat
  const [year, setYear] = useState(null);
  const [topic, setTopic] = useState(null);

  // Lesson state
  const [lesson, setLesson] = useState(null);
  const [lessonLoading, setLessonLoading] = useState(false);
  const [lessonError, setLessonError] = useState(false);

  // Quiz state
  const [quiz, setQuiz] = useState(null);
  const [chosen, setChosen] = useState(null);
  const [revealed, setRevealed] = useState(false);
  const [quizLoading, setQuizLoading] = useState(false);
  const [score, setScore] = useState({ c: 0, t: 0 });

  // Chat state
  const [chat, setChat] = useState([]);
  const [input, setInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);

  const endRef = useRef(null);
  const lessonRef = useRef(null);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [chat]);

  const C = year?.color || "#3b82f6";
  const BG = year?.bg || "#eff6ff";
  const pct = score.t > 0 ? Math.round((score.c / score.t) * 100) : null;

  const fetchLesson = async () => {
    setLessonLoading(true); setLesson(null); setLessonError(false);
    try {
      const r = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514", max_tokens: 2000,
          system: LESSON_SYS,
          messages: [{ role: "user", content: `Deliver a complete in-school classroom lesson on: "${topic}" for a Boilermaker apprentice (${year?.label}). The student has 8 years of field and shop experience — focus on theory, codes, standards, and exam-relevant knowledge.` }]
        })
      });
      const d = await r.json();
      const txt = d.content?.find(b => b.type === "text")?.text || "";
      setLesson(txt);
      setTimeout(() => lessonRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
    } catch { setLessonError(true); }
    setLessonLoading(false);
  };

  const fetchQ = async () => {
    setQuizLoading(true); setChosen(null); setRevealed(false); setQuiz(null);
    try {
      const r = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514", max_tokens: 1000,
          system: QUIZ_SYS,
          messages: [{ role: "user", content: `Theory exam question for a Boilermaker apprentice (${year?.label}) on: "${topic}". Test codes, standards, formulas, definitions — journeyman level.` }]
        })
      });
      const d = await r.json();
      const txt = d.content?.find(b => b.type === "text")?.text || "";
      setQuiz(JSON.parse(txt.replace(/```json|```/g, "").trim()));
    } catch { setQuiz({ error: true }); }
    setQuizLoading(false);
  };

  const answer = (opt) => {
    if (revealed) return;
    setChosen(opt); setRevealed(true);
    setScore(s => ({ c: s.c + (opt === quiz.correct ? 1 : 0), t: s.t + 1 }));
  };

  const sendChat = async () => {
    if (!input.trim() || chatLoading) return;
    const msg = input.trim(); setInput("");
    const history = [...chat, { role: "user", content: msg }];
    setChat(history); setChatLoading(true);
    try {
      const r = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514", max_tokens: 1000,
          system: CHAT_SYS(year?.label, topic),
          messages: history.map(m => ({ role: m.role, content: m.content }))
        })
      });
      const d = await r.json();
      const reply = d.content?.find(b => b.type === "text")?.text || "No response.";
      setChat([...history, { role: "assistant", content: reply }]);
    } catch { setChat([...history, { role: "assistant", content: "Error. Try again." }]); }
    setChatLoading(false);
  };

  const goHome = () => { setScreen("home"); setLesson(null); setQuiz(null); setChat([]); };

  // Parse lesson into sections for styled rendering
  const renderLesson = (text) => {
    if (!text) return null;
    const sections = [];
    const lines = text.split("\n");
    let current = null;

    const SECTION_HEADERS = ["OVERVIEW", "KEY CONCEPTS", "CODE REFERENCES & STANDARDS", "FORMULAS & CALCULATIONS", "EXAM TIPS"];

    lines.forEach((line, i) => {
      const trimmed = line.trim();
      const isHeader = SECTION_HEADERS.some(h => trimmed.toUpperCase().startsWith(h));
      if (isHeader) {
        if (current) sections.push(current);
        current = { header: trimmed, lines: [] };
      } else if (current) {
        current.lines.push(line);
      } else if (trimmed) {
        current = { header: null, lines: [line] };
      }
    });
    if (current) sections.push(current);

    const sectionIcons = { "OVERVIEW": "📋", "KEY CONCEPTS": "🔑", "CODE REFERENCES": "📖", "FORMULAS": "🧮", "EXAM TIPS": "✏️" };
    const getIcon = (h) => {
      const key = Object.keys(sectionIcons).find(k => h?.toUpperCase().includes(k));
      return key ? sectionIcons[key] : "📌";
    };

    return sections.map((sec, i) => (
      <div key={i} style={{ marginBottom: 24 }}>
        {sec.header && (
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12, paddingBottom: 8, borderBottom: `2px solid ${C}20` }}>
            <span style={{ fontSize: 18 }}>{getIcon(sec.header)}</span>
            <span style={{ fontWeight: 800, fontSize: 13, color: C, letterSpacing: 1, textTransform: "uppercase" }}>{sec.header}</span>
          </div>
        )}
        <div style={{ fontSize: 13, lineHeight: 1.85, color: "#334155", whiteSpace: "pre-wrap" }}>
          {sec.lines.join("\n").trim()}
        </div>
      </div>
    ));
  };

  return (
    <div style={{ minHeight: "100vh", background: "#f1f5f9", fontFamily: "'Segoe UI', system-ui, sans-serif" }}>

      {/* HEADER */}
      <div style={{ background: "linear-gradient(135deg,#1e293b,#0f172a)", padding: "0 20px", display: "flex", alignItems: "center", justifyContent: "space-between", boxShadow: "0 4px 20px rgba(0,0,0,0.2)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 0" }}>
          <div style={{ width: 40, height: 40, borderRadius: 8, background: `linear-gradient(135deg,${C},${C}88)`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, boxShadow: `0 0 14px ${C}50` }}>🔥</div>
          <div>
            <div style={{ color: "#fff", fontWeight: 800, fontSize: 15 }}>Boilermaker In-School Prep</div>
            <div style={{ color: "#475569", fontSize: 10, letterSpacing: 1.5, textTransform: "uppercase" }}>Technical Theory · Canada</div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          {pct !== null && screen === "quiz" && (
            <div style={{ background: pct >= 70 ? "#dcfce7" : "#fef2f2", color: pct >= 70 ? "#15803d" : "#dc2626", border: `1.5px solid ${pct >= 70 ? "#86efac" : "#fca5a5"}`, borderRadius: 20, padding: "4px 12px", fontSize: 12, fontWeight: 700 }}>
              {score.c}/{score.t} · {pct}%
            </div>
          )}
          {screen !== "home" && (
            <button onClick={goHome} style={{ background: "#334155", color: "#94a3b8", border: "none", borderRadius: 7, padding: "7px 14px", cursor: "pointer", fontSize: 11, fontWeight: 600 }}>← Home</button>
          )}
        </div>
      </div>

      <div style={{ maxWidth: 740, margin: "0 auto", padding: "28px 16px" }}>

        {/* ── HOME ── */}
        {screen === "home" && (
          <div>
            <div style={{ background: "linear-gradient(135deg,#1e293b,#334155)", borderRadius: 18, padding: "28px 26px", marginBottom: 22, boxShadow: "0 6px 28px rgba(0,0,0,0.12)", position: "relative", overflow: "hidden" }}>
              <div style={{ position: "absolute", right: -10, top: -15, fontSize: 110, opacity: 0.06, userSelect: "none" }}>📚</div>
              <div style={{ fontSize: 22, fontWeight: 900, color: "#fff", marginBottom: 6 }}>In-School Technical Theory</div>
              <div style={{ color: "#94a3b8", fontSize: 13, lineHeight: 1.6 }}>Structured lessons, practice questions, and instructor chat for every in-school unit — from Year 1 through Red Seal.</div>
            </div>

            {/* Year */}
            <div style={{ background: "#fff", borderRadius: 16, padding: 22, marginBottom: 14, boxShadow: "0 2px 10px rgba(0,0,0,0.05)" }}>
              <div style={{ fontSize: 10, fontWeight: 800, letterSpacing: 2, color: "#94a3b8", textTransform: "uppercase", marginBottom: 14 }}>Step 1 — Year</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                {YEARS.map(y => {
                  const sel = year?.id === y.id;
                  return (
                    <button key={y.id} onClick={() => { setYear(y); setTopic(null); }} style={{ background: sel ? y.bg : "#f8fafc", border: `2px solid ${sel ? y.color : "#e2e8f0"}`, borderRadius: 12, padding: "14px", cursor: "pointer", textAlign: "left", boxShadow: sel ? `0 4px 14px ${y.color}22` : "none", transition: "all .15s" }}>
                      <div style={{ display: "flex", justifyContent: "space-between" }}>
                        <span style={{ fontSize: 20 }}>{y.icon}</span>
                        {sel && <span style={{ color: y.color, fontWeight: 900 }}>✓</span>}
                      </div>
                      <div style={{ fontWeight: 700, fontSize: 12, color: sel ? y.color : "#334155", marginTop: 8 }}>{y.label}</div>
                      <div style={{ fontSize: 10, color: "#94a3b8", marginTop: 2 }}>{y.desc} · {y.topics.length} units</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Topic */}
            {year && (
              <div style={{ background: "#fff", borderRadius: 16, padding: 22, marginBottom: 14, boxShadow: "0 2px 10px rgba(0,0,0,0.05)" }}>
                <div style={{ fontSize: 10, fontWeight: 800, letterSpacing: 2, color: "#94a3b8", textTransform: "uppercase", marginBottom: 14 }}>Step 2 — Unit</div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  {year.topics.map(t => {
                    const sel = topic === t;
                    return (
                      <button key={t} onClick={() => setTopic(t)} style={{ background: sel ? C : "#f1f5f9", color: sel ? "#fff" : "#475569", border: `1.5px solid ${sel ? C : "#e2e8f0"}`, borderRadius: 20, padding: "8px 16px", cursor: "pointer", fontSize: 12, fontWeight: 600, boxShadow: sel ? `0 3px 10px ${C}35` : "none", transition: "all .15s" }}>{t}</button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Mode */}
            {year && topic && (
              <div style={{ background: "#fff", borderRadius: 16, padding: 22, boxShadow: "0 2px 10px rgba(0,0,0,0.05)" }}>
                <div style={{ fontSize: 10, fontWeight: 800, letterSpacing: 2, color: "#94a3b8", textTransform: "uppercase", marginBottom: 14 }}>Step 3 — Mode</div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
                  {[
                    { icon: "📖", label: "Lesson", desc: "Full classroom lesson with theory, codes & exam tips", action: () => { setScreen("lesson"); fetchLesson(); } },
                    { icon: "📋", label: "Quiz", desc: "Theory exam questions with scoring & explanations", action: () => { setScore({ c: 0, t: 0 }); setScreen("quiz"); setTimeout(fetchQ, 80); } },
                    { icon: "💬", label: "Ask", desc: "Ask the instructor anything about this unit", action: () => { setChat([{ role: "assistant", content: `Ready for "${topic}" questions. What needs explaining — a concept, a code clause, a formula, or how it shows up on the exam?` }]); setScreen("chat"); } },
                  ].map(m => (
                    <button key={m.label} onClick={m.action} style={{ background: BG, border: `2px solid ${C}`, borderRadius: 14, padding: "18px 14px", cursor: "pointer", textAlign: "left", boxShadow: `0 4px 14px ${C}18`, transition: "all .15s" }}>
                      <div style={{ fontSize: 24, marginBottom: 8 }}>{m.icon}</div>
                      <div style={{ fontWeight: 800, fontSize: 13, color: "#1e293b", marginBottom: 4 }}>{m.label}</div>
                      <div style={{ fontSize: 10, color: "#64748b", lineHeight: 1.5 }}>{m.desc}</div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── LESSON ── */}
        {screen === "lesson" && (
          <div>
            <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 20 }}>
              <span style={{ background: BG, color: C, border: `1.5px solid ${C}44`, borderRadius: 20, padding: "5px 14px", fontSize: 11, fontWeight: 700 }}>{year?.icon} {year?.label}</span>
              <span style={{ color: "#94a3b8" }}>›</span>
              <span style={{ background: "#e2e8f0", color: "#475569", borderRadius: 20, padding: "5px 14px", fontSize: 11, fontWeight: 600 }}>📖 {topic}</span>
            </div>

            {lessonLoading && (
              <div style={{ background: "#fff", borderRadius: 18, padding: 56, textAlign: "center", boxShadow: "0 4px 20px rgba(0,0,0,0.06)" }}>
                <div style={{ fontSize: 44, marginBottom: 14 }}>📚</div>
                <div style={{ color: C, fontWeight: 700, fontSize: 15, marginBottom: 6 }}>Building your lesson...</div>
                <div style={{ color: "#94a3b8", fontSize: 12 }}>Compiling theory, codes & exam content</div>
              </div>
            )}

            {lessonError && (
              <div style={{ background: "#fef2f2", border: "2px solid #fecaca", borderRadius: 14, padding: 28, textAlign: "center", color: "#dc2626" }}>
                <div style={{ fontSize: 32, marginBottom: 8 }}>⚠️</div>
                <div style={{ fontWeight: 700, marginBottom: 12 }}>Couldn't load lesson.</div>
                <button onClick={fetchLesson} style={{ background: C, color: "#fff", border: "none", borderRadius: 8, padding: "10px 22px", cursor: "pointer", fontWeight: 700 }}>Retry</button>
              </div>
            )}

            {lesson && !lessonLoading && (
              <>
                <div ref={lessonRef} style={{ background: "#fff", borderRadius: 16, padding: "28px 30px", boxShadow: "0 4px 24px rgba(0,0,0,0.07)", marginBottom: 16, borderTop: `4px solid ${C}` }}>
                  <div style={{ fontSize: 20, fontWeight: 900, color: "#1e293b", marginBottom: 4 }}>{topic}</div>
                  <div style={{ fontSize: 11, color: "#94a3b8", marginBottom: 28, letterSpacing: 0.5 }}>{year?.label} · In-School Technical Lesson</div>
                  {renderLesson(lesson)}
                </div>

                {/* After lesson — jump to quiz or chat */}
                <div style={{ background: "#fff", borderRadius: 14, padding: 20, boxShadow: "0 2px 10px rgba(0,0,0,0.05)" }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: "#475569", marginBottom: 12 }}>Ready to test yourself?</div>
                  <div style={{ display: "flex", gap: 10 }}>
                    <button onClick={() => { setScore({ c: 0, t: 0 }); setScreen("quiz"); fetchQ(); }} style={{ flex: 1, background: `linear-gradient(135deg,${C},${C}cc)`, color: "#fff", border: "none", borderRadius: 10, padding: "12px", cursor: "pointer", fontWeight: 700, fontSize: 13, boxShadow: `0 4px 14px ${C}40` }}>
                      📋 Practice Quiz on This Unit
                    </button>
                    <button onClick={() => { setChat([{ role: "assistant", content: `You just finished the lesson on "${topic}". What do you want me to clarify or go deeper on?` }]); setScreen("chat"); }} style={{ flex: 1, background: BG, color: C, border: `2px solid ${C}`, borderRadius: 10, padding: "12px", cursor: "pointer", fontWeight: 700, fontSize: 13 }}>
                      💬 Ask Questions
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* ── QUIZ ── */}
        {screen === "quiz" && (
          <div>
            <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 20 }}>
              <span style={{ background: BG, color: C, border: `1.5px solid ${C}44`, borderRadius: 20, padding: "5px 14px", fontSize: 11, fontWeight: 700 }}>{year?.icon} {year?.label}</span>
              <span style={{ color: "#94a3b8" }}>›</span>
              <span style={{ background: "#e2e8f0", color: "#475569", borderRadius: 20, padding: "5px 14px", fontSize: 11, fontWeight: 600 }}>{topic}</span>
            </div>

            {quizLoading && (
              <div style={{ background: "#fff", borderRadius: 18, padding: 52, textAlign: "center", boxShadow: "0 4px 20px rgba(0,0,0,0.06)" }}>
                <div style={{ fontSize: 40, marginBottom: 12 }}>📋</div>
                <div style={{ color: C, fontWeight: 700, fontSize: 14 }}>Loading theory question...</div>
              </div>
            )}

            {!quizLoading && quiz && !quiz.error && (
              <>
                <div style={{ background: "#fff", borderRadius: 16, padding: 26, marginBottom: 14, borderLeft: `5px solid ${C}`, boxShadow: "0 4px 20px rgba(0,0,0,0.06)" }}>
                  <div style={{ fontSize: 10, fontWeight: 800, color: "#94a3b8", letterSpacing: 2, textTransform: "uppercase", marginBottom: 10 }}>Theory Question {score.t + 1}</div>
                  <div style={{ fontSize: 15, lineHeight: 1.8, color: "#1e293b", fontWeight: 500 }}>{quiz.question}</div>
                </div>

                {["A","B","C","D"].map(opt => {
                  let bg = "#f8fafc", border = "#e2e8f0", color = "#334155", dot = "#e2e8f0", dotC = "#64748b", lbl = opt;
                  if (revealed) {
                    if (opt === quiz.correct) { bg = "#f0fdf4"; border = "#22c55e"; color = "#15803d"; dot = "#22c55e"; dotC = "#fff"; lbl = "✓"; }
                    else if (opt === chosen) { bg = "#fef2f2"; border = "#ef4444"; color = "#dc2626"; dot = "#ef4444"; dotC = "#fff"; lbl = "✗"; }
                  } else if (opt === chosen) { bg = BG; border = C; dot = C; dotC = "#fff"; }
                  return (
                    <button key={opt} onClick={() => answer(opt)} style={{ width: "100%", background: bg, border: `2px solid ${border}`, borderRadius: 12, padding: "14px 18px", marginBottom: 10, cursor: revealed ? "default" : "pointer", textAlign: "left", color, fontSize: 13, fontWeight: 500, display: "flex", gap: 14, alignItems: "center", transition: "all .15s" }}>
                      <span style={{ minWidth: 28, height: 28, borderRadius: "50%", background: dot, color: dotC, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 11, flexShrink: 0 }}>{lbl}</span>
                      {quiz.options[opt]}
                    </button>
                  );
                })}

                {revealed && (
                  <>
                    <div style={{ background: chosen === quiz.correct ? "#f0fdf4" : "#fef2f2", border: `2px solid ${chosen === quiz.correct ? "#86efac" : "#fca5a5"}`, borderRadius: 14, padding: 18, marginTop: 6, marginBottom: 16, color: chosen === quiz.correct ? "#15803d" : "#dc2626", fontSize: 13, lineHeight: 1.75 }}>
                      <span style={{ fontWeight: 800 }}>{chosen === quiz.correct ? "✓ Correct. " : "✗ Incorrect. "}</span>
                      {quiz.explanation}
                    </div>
                    <div style={{ display: "flex", gap: 10 }}>
                      <button onClick={goHome} style={{ background: "#f1f5f9", color: "#64748b", border: "none", borderRadius: 10, padding: "12px 18px", cursor: "pointer", fontWeight: 600, fontSize: 12 }}>← Back</button>
                      <button onClick={fetchQ} style={{ flex: 1, background: `linear-gradient(135deg,${C},${C}cc)`, color: "#fff", border: "none", borderRadius: 10, padding: "12px 20px", cursor: "pointer", fontWeight: 700, fontSize: 14, boxShadow: `0 4px 14px ${C}40` }}>Next Question →</button>
                    </div>
                  </>
                )}
              </>
            )}

            {!quizLoading && quiz?.error && (
              <div style={{ background: "#fef2f2", border: "2px solid #fecaca", borderRadius: 14, padding: 28, textAlign: "center", color: "#dc2626" }}>
                <div style={{ fontSize: 32, marginBottom: 8 }}>⚠️</div>
                <div style={{ fontWeight: 700, marginBottom: 12 }}>Couldn't load question.</div>
                <button onClick={fetchQ} style={{ background: C, color: "#fff", border: "none", borderRadius: 8, padding: "10px 22px", cursor: "pointer", fontWeight: 700 }}>Retry</button>
              </div>
            )}
          </div>
        )}

        {/* ── CHAT ── */}
        {screen === "chat" && (
          <div>
            <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 20 }}>
              <span style={{ background: BG, color: C, border: `1.5px solid ${C}44`, borderRadius: 20, padding: "5px 14px", fontSize: 11, fontWeight: 700 }}>{year?.icon} {year?.label}</span>
              <span style={{ color: "#94a3b8" }}>›</span>
              <span style={{ background: "#e2e8f0", color: "#475569", borderRadius: 20, padding: "5px 14px", fontSize: 11, fontWeight: 600 }}>💬 {topic}</span>
            </div>

            <div style={{ background: "#fff", border: "1.5px solid #e2e8f0", borderRadius: 18, height: 430, overflowY: "auto", padding: 18, display: "flex", flexDirection: "column", gap: 12, boxShadow: "0 4px 20px rgba(0,0,0,0.05)" }}>
              {chat.map((m, i) => (
                <div key={i} style={{ background: m.role === "user" ? `linear-gradient(135deg,${C},${C}dd)` : "#f8fafc", color: m.role === "user" ? "#fff" : "#334155", border: m.role === "user" ? "none" : "1.5px solid #e2e8f0", borderRadius: m.role === "user" ? "18px 18px 4px 18px" : "18px 18px 18px 4px", padding: "13px 16px", fontSize: 13, lineHeight: 1.8, alignSelf: m.role === "user" ? "flex-end" : "flex-start", maxWidth: "88%", whiteSpace: "pre-wrap", boxShadow: m.role === "user" ? `0 4px 12px ${C}30` : "0 1px 4px rgba(0,0,0,0.04)" }}>
                  {m.role === "assistant" && <div style={{ fontSize: 10, fontWeight: 800, color: C, marginBottom: 5, letterSpacing: 1.5 }}>📚 INSTRUCTOR</div>}
                  {m.content}
                </div>
              ))}
              {chatLoading && (
                <div style={{ background: "#f8fafc", border: "1.5px solid #e2e8f0", borderRadius: "18px 18px 18px 4px", padding: "13px 16px", alignSelf: "flex-start" }}>
                  <div style={{ fontSize: 10, fontWeight: 800, color: C, marginBottom: 5, letterSpacing: 1.5 }}>📚 INSTRUCTOR</div>
                  <span style={{ color: "#94a3b8" }}>Thinking...</span>
                </div>
              )}
              <div ref={endRef} />
            </div>

            <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
              <input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === "Enter" && sendChat()}
                placeholder="Ask about theory, a code clause, a formula..."
                style={{ flex: 1, background: "#fff", border: "1.5px solid #e2e8f0", borderRadius: 12, padding: "13px 16px", fontSize: 13, color: "#334155", outline: "none", boxShadow: "0 2px 6px rgba(0,0,0,0.04)" }} />
              <button onClick={sendChat} style={{ background: `linear-gradient(135deg,${C},${C}cc)`, color: "#fff", border: "none", borderRadius: 12, padding: "13px 22px", cursor: "pointer", fontWeight: 700, fontSize: 14, boxShadow: `0 4px 12px ${C}40` }}>Send</button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
