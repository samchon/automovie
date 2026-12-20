import { AutoMovieGeometryPhysics } from "@automovie/geometry";
import type {
  IAutoMovieCompilerMotion as Motion,
  IAutoMovieCompilerVerdict as Verdict,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";
import { AutoMoviePhysicsClearance } from "@automovie/physics";

import { motionFailure } from "../motion/motionFailure";
import type { installPerformance } from "../performance/installPerformance";
import { MotionEnvelope } from "../performance/MotionEnvelope";
import { readPhysicalShape } from "../performance/readPhysicalShape";
import { recordingSchedule } from "../playback/recordingSchedule";

function assess(reader: Reader, input: Reader.IInspection): ReturnType<Motion["inspect"]> {
  const { interval, pair, representation, clearance } = input;
  const { start, end } = interval;
  if (!(start >= reader.interval.start && end <= reader.interval.end && start <= end &&
        Number.isFinite(clearance) && clearance >= 0 && pair[0] !== pair[1]))
    return motionFailure("motion.inspect", "range", null, "two distinct subjects and a covered interval",
      "Invalid comparison domain or clearance.");
  const opening = reader.read({ filmSecond: start });
  if (!opening.success) return opening;
  const sample = opening.value;
  const evidence: Reader.IEvidence[] = [];
  const envelope = MotionEnvelope.of(reader);
  const left = envelope?.bound(pair[0], interval);
  const right = envelope?.bound(pair[1], interval);
  const keys = new Set([start, end]);
  for (const entry of left?.boundaries ?? []) keys.add(entry.filmSecond);
  for (const entry of right?.boundaries ?? []) keys.add(entry.filmSecond);
  const times = [...keys].sort((a, b) => a - b);
  const first = sample.shapes.filter((s) => s.entryId === pair[0]);
  const second = sample.shapes.filter((s) => s.entryId === pair[1]);
  if (!pair.every((id) => sample.performers.some((s) => s.id === id)))
    return motionFailure("motion.inspect", "reference", null, "two selected subjects", "A subject is absent.");
  let verdict: Verdict = { type: "proof", representation };
  if (!first.length || !second.length || representation === "display")
    verdict = { type: "undecided", representation, reason: representation === "display"
      ? "A proxy distance does not certify a corrected display surface."
      : "A subject has no retained physical shapes." };
  if (representation === "proxy" && (start < end || input.terminal))
    for (const a of first) for (const b of second) {
      const x = readPhysicalShape(a);
      const y = readPhysicalShape(b);
      const distance = x && y ? AutoMovieGeometryPhysics.preparePhysicalShapePairDistance(x, y) : null;
      const check = (lo: number, hi: number, domain: Reader.IEvidence["domain"]): void => {
        const result: Verdict = AutoMoviePhysicsClearance.certify(lo, hi, left?.maximumSpeed ?? null,
          right?.maximumSpeed ?? null, clearance, 0, (time) => {
            if (distance === null || !left || !right) return null;
            if (time === start) return distance(a.frame, b.frame);
            const row = reader.read({ filmSecond: time, side: time === hi && lo < hi ? "left" : undefined });
            if (!row.success) return null;
            const u = row.value.shapes.find((shape) => shape.id === a.id);
            const v = row.value.shapes.find((shape) => shape.id === b.id);
            return u && v ? distance(u.frame, v.frame) : null;
          });
        if (result.type !== "proof") {
          evidence.push({ shapes: [a.id, b.id], domain, verdict: result });
          if (verdict.type === "proof" || result.type === "violation") verdict = result;
        }
      };
      for (let i: number = 1; i < times.length; i++) {
        const lo = times[i - 1]!;
        const hi = times[i]!;
        check(lo, hi, { start: lo, end: hi });
      }
      if (input.terminal) check(end, end, { filmSecond: end });
    }
  return { success: true, value: { ...input, verdict, evidence } };
}

export function installAudit(
  performance: Pick<ReturnType<ReturnType<typeof installPerformance>>, "prepare">,
): Pick<Motion, "boundWindow" | "inspect" | "audit"> {
  return {
    boundWindow(window) {
      const result = performance.prepare(window.performance, { performers: [window.performer],
        shapes: [window.performer], interval: window.interval });
      if (!result.success) return result;
      const bound = MotionEnvelope.of(result.value)?.bound(window.performer, window.interval);
      return bound ? { success: true, value: bound }
        : motionFailure("motion.bounds", "uncertain", window.performer, "a continuous swept enclosure",
            "This reader has no retained enclosure for the requested subject.");
    },
    inspect(source, input) {
      const result = performance.prepare(source, { performers: input.pair, shapes: input.pair,
        display: input.representation === "display" ? input.pair : undefined, interval: input.interval });
      if (!result.success) return result;
      return assess(result.value!, input);
    },
    audit(source, rate) {
      const prepared = performance.prepare(source);
      if (!prepared.success) return prepared;
      const reader: Reader = prepared.value!;
      const schedule = recordingSchedule(reader, rate);
      if (!schedule) return motionFailure("motion.audit", "range", null, "a positive rational rate",
        "The requested sampling schedule cannot be represented.");
      const opening = reader.read({ filmSecond: reader.interval.start });
      if (!opening.success) return opening;
      const ids = opening.value.performers.map((row) => row.id);
      const checks: Motion.ICheck[] = [];
      if (ids.length < 2) return { success: true, value: checks };
      const shapes = performance.prepare(source, { shapes: ids });
      if (!shapes.success) return shapes;
      for (const [i, a] of ids.entries()) for (const b of ids.slice(i + 1)) {
        const result = assess(shapes.value!, { pair: [a, b], interval: reader.interval,
          representation: "proxy", terminal: true, clearance: 0 });
        if (!result.success) return result;
        checks.push({ condition: JSON.stringify(["clearance", a, b]), interval: reader.interval,
          samples: schedule.filmSeconds, verdict: result.value.verdict, evidence: result.value.evidence, findings: [] });
      }
      return { success: true, value: checks };
    },
  };
}
