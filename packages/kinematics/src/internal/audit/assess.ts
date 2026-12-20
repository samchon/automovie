import { AutoMovieGeometryPhysics as Geometry, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieCompilerMotion as Motion,
  IAutoMovieCompilerVerdict as Verdict,
  IAutoMovieEnvironmentCollisionShape as Shape,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";
import { AutoMoviePhysicsClearance } from "@automovie/physics";

import { motionFailure } from "../motion/motionFailure";
import { MotionEnvelope } from "../performance/MotionEnvelope";
import { readPhysicalShape } from "../performance/readPhysicalShape";

export function assess(
  reader: Reader,
  input: Reader.IInspection,
  samples: readonly number[] = [],
): ReturnType<Motion["inspect"]> {
  const { interval, pair, representation, clearance } = input;
  const { start, end } = interval;
  if (!(start >= reader.interval.start && end <= reader.interval.end && start <= end &&
        clearance >= 0 && clearance <= Number.MAX_VALUE && pair[0] !== pair[1]))
    return motionFailure("motion.inspect", "range", null, "two distinct subjects and a covered interval",
      "Invalid comparison domain or clearance.");

  const envelope = MotionEnvelope.of(reader);
  const bounds = pair.map((id) => envelope?.bound(id, interval));
  const keys = new Set([start, end]);
  for (const bound of bounds) {
    for (const entry of bound?.boundaries ?? []) keys.add(entry.filmSecond);
    for (const piece of bound?.pieces ?? []) {
      keys.add(piece.interval.start);
      keys.add(piece.interval.end);
    }
  }
  for (const time of samples) keys.add(time);
  if (bounds.some((bound) => !bound)) {
    for (const action of reader.actions) if (pair.includes(action.performer)) {
      keys.add(action.interval.start);
      keys.add(action.interval.end);
      for (const anchor of action.instants) keys.add(anchor.filmSecond);
    }
  }
  const times = [...keys].filter((t) => start <= t && t <= end).sort((a, b) => a - b);
  const seen = new Set<string>();
  const evidence: Reader.IEvidence[] = [];
  const proof: Verdict = { type: "proof", representation };
  const unknown = (reason: string): Verdict => ({ type: "undecided", representation, reason });
  let verdict: Verdict = representation === "display"
    ? unknown("A proxy distance does not certify a corrected display surface.") : proof;

  function record(result: Verdict, domain: Reader.IEvidence["domain"], a?: Shape, b?: Shape): void {
    if (result.type === "proof") return;
    if (verdict.type === "proof" || (result.type === "violation" && verdict.type !== "violation"))
      verdict = result;
    if (a && b) evidence.push({ shapes: [a.id, b.id], domain, verdict: result });
  }
  function same(a: Shape, b: Shape): boolean {
    if (a.entryId !== b.entryId || a.id !== b.id || a.partId !== b.partId) return false;
    const x = a.geometry;
    const y = b.geometry;
    switch (x.kind) {
      case "box": return y.kind === "box" && V.equals(x.halfExtents, y.halfExtents);
      case "capsule": return y.kind === "capsule" && x.radius === y.radius && x.halfLength === y.halfLength;
      case "sphere": return y.kind === "sphere" && x.radius === y.radius;
      case "hull": return y.kind === "hull" && x.points.length === y.points.length &&
        x.points.every((p, i) => V.equals(p, y.points[i]!));
      case "ground": return false;
    }
  }
  function select(sample: Reader.ISample, id: string): Shape[] {
    if (!sample.performers.some((s) => s.id === id)) return [];
    seen.add(id);
    return sample.shapes.filter((s) => s.entryId === id);
  }
  function matching(actual: Shape[], expected: Shape[]): boolean {
    return actual.length === expected.length &&
      expected.every((a) => actual.some((b) => same(a, b)));
  }
  function speed(i: number, shape: Shape, lo: number, hi: number): number | null {
    return bounds[i]?.pieces.find((p) => p.body === pair[i] && p.shape === shape.id &&
      p.interval.start <= lo && hi <= p.interval.end)?.maximumSpeed ?? null;
  }

  // hpp-core bc815168 src/continuous-validation/body-pair-collision.cc:70-128,
  // tests/test-continuous-validation.cc:134-153. Each continuous path needs its
  // own speed bound. Boundary values may belong to neither adjacent path.
  function check(open: Reader.ISample, close: Reader.ISample, domain: Reader.IEvidence["domain"]): void {
    const lo = open.filmSecond;
    const hi = close.filmSecond;
    const first = select(open, pair[0]);
    const second = select(open, pair[1]);
    const closing = lo === hi ? [first, second] : pair.map((id) => select(close, id));
    if (representation === "display") return;
    let changed = false;
    for (const [i, shapes] of [first, second].entries()) {
      const id = pair[i]!;
      const ids = new Set(shapes.map((s) => s.id));
      const openingKey = bounds[i]?.boundaries.find((b) => b.filmSecond === lo);
      const closingKey = bounds[i]?.boundaries.find((b) => b.filmSecond === hi);
      const expected = lo === hi ? [openingKey?.at] : [
        openingKey?.right, closingKey?.left,
        bounds[i]?.pieces.filter((p) => p.body === id && p.interval.start <= lo &&
          hi <= p.interval.end).map((p) => p.shape),
      ];
      if (!shapes.length || ids.size !== shapes.length ||
          expected.some((list) => list === null || (list !== undefined &&
            (list.length !== ids.size || list.some((key) => !ids.has(key))))) ||
          (lo !== hi && !matching(closing[i]!, shapes))) {
        changed = true;
        record(unknown("Unresolved shape membership or geometry for " + id + " at " + lo + "."), domain);
      }
    }
    if (changed && lo !== hi) {
      // A changed shape cannot reuse an earlier distance query. Both limits
      // may still give a concrete witness even without a continuous bound.
      check(open, open, { filmSecond: lo, side: "right" });
      check(close, close, { filmSecond: hi, side: "left" });
      return;
    }
    // Each pair refines the same interval. Keep only the validated shapes
    // at each distinct split, including a failed observation. The end is
    // the left limit and must never be read as the exact boundary pose.
    function index(shapes: Shape[]) {
      return new Map(shapes.map((s) => [s.id, s.frame]));
    }
    const limits = closing.map(index);
    const interior = new Map<number, typeof limits | null>();
    function at(t: number) {
      if (t === hi) return limits;
      const known = interior.get(t);
      if (known !== undefined) return known;
      const sample = reader.read({ filmSecond: t });
      const rows = sample.success ? pair.map((id) => select(sample.value, id)) : null;
      const result = rows && matching(rows[0]!, first) && matching(rows[1]!, second) ? rows.map(index) : null;
      interior.set(t, result);
      return result;
    }
    function bind(shapes: Shape[], i: number) {
      return shapes.map((shape) => ({ shape, solid: readPhysicalShape(shape), rate: lo === hi ? 0 : speed(i, shape, lo, hi) }));
    }
    const left = bind(first, 0);
    const right = bind(second, 1);
    for (const { shape: a, solid: x, rate: u } of left) for (const { shape: b, solid: y, rate: v } of right) {
      const distance = x && y ? Geometry.preparePhysicalShapePairDistance(x, y) : null;
      const result = AutoMoviePhysicsClearance.certify(lo, hi, u, v, clearance, 0, (filmSecond) => {
          if (!distance) return null;
          if (filmSecond === lo) return distance(a.frame, b.frame);
          const placed = at(filmSecond);
          return placed ? distance(placed[0]!.get(a.id)!, placed[1]!.get(b.id)!) : null;
        });
      record(result, domain, a, b);
    }
  }

  for (const [i, filmSecond] of times.entries()) {
    const next = times[i + 1];
    if (next !== undefined || input.terminal || start === end) {
      const at = reader.read({ filmSecond });
      if (!at.success) return at;
      if (next !== undefined || input.terminal) check(at.value, at.value, { filmSecond });
      else for (const id of pair) select(at.value, id);
    }
    if (next === undefined) continue;
    const after = reader.read({ filmSecond, side: "right" });
    if (!after.success) return after;
    const before = reader.read({ filmSecond: next, side: "left" });
    if (!before.success) return before;
    check(after.value, before.value, { start: filmSecond, end: next });
  }
  if (pair.some((id) => !seen.has(id)))
    return motionFailure("motion.inspect", "reference", null, "two selected subjects", "A subject is absent.");
  return { success: true, value: { ...input, verdict, evidence } };
}
