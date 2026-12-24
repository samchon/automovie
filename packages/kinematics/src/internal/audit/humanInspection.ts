import type {
  IAutoMovieInspectionDiagnostics as Diagnostics,
  IAutoMovieMotionHumanVerdicts as Human,
  IAutoMovieCompilerMotion as Motion,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";

export const humanInspection: Motion["audit"]["humanInspection"] = (
  report,
  performers,
  start = 0,
) => {
  const support = new Set([
    "floor",
    "slip",
    "lift",
    "balance",
    "skate",
    "loose",
    "afloat",
    "statics",
    "unloaded",
  ]);
  const checks = [
    "timing",
    "tangle",
    "floor",
    "slip",
    "lift",
    "jump",
    "reversal",
    "speed",
    "balance",
    "skate",
    "loose",
    "afloat",
    "statics",
    "range",
    "unloaded",
    "turn",
  ];
  const paths = new Map<string, string[]>();
  const coverage: Diagnostics.ICoverage[] = [];
  const findings: Diagnostics.IFinding[] = [];
  const missing = (key: string) => motionFailure(
    "motion.humanInspection",
    "reference",
    key,
    "one unambiguous path for each performer",
    "A performer path is missing or ambiguous.",
  );
  if (!(Math.abs(start) <= Number.MAX_VALUE))
    return motionFailure("motion.humanInspection", "range", null, "a finite opening", "Invalid film opening.");
  function cover(key: string, name: string, excluded: boolean): void {
    const row = {
      check: "human-" + name,
      key,
      paths: paths.get(key)!,
      required: !excluded,
    };
    const error = report.errors?.find(
      (e) => (e.path === key || !e.path) && (!e.axis || e.axis === name),
    );
    if (excluded)
      coverage.push({ ...row, success: false, type: "excluded", reason: "No floor support." });
    else if (error)
      coverage.push({ ...row, success: false, type: "unsupported", reason: error.reason });
    else coverage.push({ ...row, success: true });
  }
  for (const p of performers) {
    if (!p.path || paths.has(p.subject)) return missing(p.subject);
    paths.set(p.subject, [p.path]);
    for (const check of checks)
      cover(p.subject, check, p.airborne && support.has(check));
  }
  for (const [i, a] of performers.entries()) for (
    const b of
    performers.slice(i + 1)
  ) {
    const key = a.subject + "+" + b.subject;
    if (paths.has(key)) return missing(key);
    paths.set(key, [a.path, b.path]);
    cover(key, "partner", false);
  }
  const groups = new Map<string, Map<string, Human.IFinding[]>>();
  for (const row of report.findings) {
    const members = paths.get(row.subject);
    if (!members || (row.check ===
      "partner") !== (members.length ===
      2))
      return missing(row.subject);
    let bySubject = groups.get(row.check);
    if (!bySubject) groups.set(row.check, bySubject = new Map());
    const group = bySubject.get(row.subject);
    if (group) group.push(row);
    else bySubject.set(row.subject, [row]);
  }
  for (const bySubject of groups.values()) for (
    const group of
    bySubject.values()
  ) {
    const worst = group.reduce((best, row) => row.value > best.value ||
      (row.value === best.value && row.time < best.time) ? row : best);
    const { check, subject: key, value, limit, time, act, instance, where } = worst;
    const timing = check === "timing";
    const unit = ["speed", "skate", "loose"].includes(check)
      ? "m/s"
      : ["range", "unloaded", "turn"].includes(check)
        ? "deg"
        : "m";
    const filmTime = time - start;
    if (
      !timing &&
      ![filmTime, value, limit].every((n) => Math.abs(n) <= Number.MAX_VALUE)
    )
      return motionFailure("motion.humanInspection", "range", key,
        "finite readings on the film clock", "The measurement cannot be represented.");
    findings.push({
      check: "human-" + check,
      key,
      paths: paths.get(key)!,
      category: "error",
      confidence: "confirmed",
      code: timing ? "timing-faulty" : check + "-exceeded",
      message: timing
        ? group.map((row) => row.where).join(", ")
        : key + "." + act + "#" + instance + " " + check + " exceeded at " + where + ".",
      witness: timing
        ? {
            rank: group.length,
            measurements: [
              { name: "faults", value: group.length, unit: "faults" },
            ],
          }
        : {
            rank: value,
            time: { filmTime },
            measurements: [
              { name: check, value, limit, unit },
              { name: "seconds", value: filmTime, unit: "s" },
            ],
          },
    });
  }
  for (const error of report.errors ??
    [])
    if (
    error.path &&
    !paths.has(error.path)
  )
    return missing(error.path);
  return { success: true, value: { findings, coverage } };
};
