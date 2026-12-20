import { AutoMovieGeometryPhysics } from "@automovie/geometry";
import type {
  IAutoMovieCompilerMotion as Motion,
  IAutoMovieCompilerVerdict as Verdict,
  IAutoMovieEnvironmentCollisionShape as Shape,
  IAutoMoviePerformanceReader as Reader,
  IAutoMoviePhysicalShape,
  IAutoMovieWorldBounds,
} from "@automovie/interface";
import { AutoMoviePhysicsClearance } from "@automovie/physics";

import { motionFailure } from "../motion/motionFailure";
import type { installPerformance } from "../performance/installPerformance";
import { retainedMotion } from "../performance/retainedMotion";
import { recordingSchedule } from "../playback/recordingSchedule";

function physical(shape: Shape): IAutoMoviePhysicalShape | null {
  if (shape.geometry.kind === "ground") return null;
  const geometry = shape.geometry.kind === "hull" ? { ...shape.geometry, points: [...shape.geometry.points] } : shape.geometry;
  return { ...geometry, id: shape.id, material: "",
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } };
}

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
  const held: boolean = retainedMotion in reader && reader[retainedMotion] === "held";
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
      const x = physical(a);
      const y = physical(b);
      const distance = x && y ? AutoMovieGeometryPhysics.preparePhysicalShapePairDistance(x, y) : null;
      const speed = held ? 0 : null;
      const check = (lo: number, hi: number, domain: Reader.IEvidence["domain"]): void => {
        const result: Verdict = AutoMoviePhysicsClearance.certify(lo, hi, speed, speed, clearance, 0, (time) => {
          if (distance === null) return null;
          if (held || time === start) return distance(a.frame, b.frame);
          if (time === end && !input.terminal) return null;
          const row = reader.read({ filmSecond: time });
          if (!row.success) return null;
          const u = row.value.shapes.find((shape) => shape.id === a.id);
          const v = row.value.shapes.find((shape) => shape.id === b.id);
          if (!u || !v) return null;
          const p = physical(u);
          const q = physical(v);
          return p && q ? AutoMovieGeometryPhysics.preparePhysicalShapePairDistance(p, q)(u.frame, v.frame) : null;
        });
        if (result.type !== "proof") {
          evidence.push({ shapes: [a.id, b.id], domain, verdict: result });
          if (verdict.type === "proof" || result.type === "violation") verdict = result;
        }
      };
      if (start < end) check(start, end, interval);
      if (input.terminal) check(end, end, { filmSecond: end });
    }
  return { success: true, value: { ...input, verdict, evidence } };
}

export function installAudit(
  performance: ReturnType<ReturnType<typeof installPerformance>>,
): Pick<Motion, "boundWindow" | "inspect" | "audit"> {
  return {
    boundWindow(window) {
      const result = performance.prepare(window.performance, { performers: [window.performer],
        shapes: [window.performer], interval: window.interval });
      if (!result.success) return result;
      const reader = result.value;
      if (!reader || !(retainedMotion in reader) || reader[retainedMotion] !== "held")
        return motionFailure("motion.bounds", "uncertain", window.performer, "a continuous swept enclosure",
          "This motion has no retained enclosure.");
      const { start, end } = window.interval;
      const read = reader.read({ filmSecond: start });
      if (!read.success) return read;
      const shapes = read.value.shapes.filter((shape) => shape.entryId === window.performer);
      if (!shapes.length) return motionFailure("motion.bounds", "reference", window.performer,
        "retained subject shapes", "No physical extent is available.");
      const bounds: IAutoMovieWorldBounds = structuredClone(shapes[0]!.bounds);
      for (const shape of shapes) for (const axis of ["x", "y", "z"] as const) {
        bounds.min[axis] = Math.min(bounds.min[axis], shape.bounds.min[axis]);
        bounds.max[axis] = Math.max(bounds.max[axis], shape.bounds.max[axis]);
      }
      const ids: string[] = shapes.map((s) => s.id);
      return { success: true, value: {
        interval: window.interval, bounds, maximumSpeed: 0,
        pieces: start === end ? [] : shapes.map((s) => ({ interval: window.interval, body: window.performer,
          shape: s.id, bounds: s.bounds, maximumSpeed: 0 })),
        boundaries: start === end ? [{ filmSecond: start, left: null, at: ids, right: null }] : [
          { filmSecond: start, left: null, at: ids, right: ids },
          { filmSecond: end, left: ids, at: ids, right: null },
        ],
      } };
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
