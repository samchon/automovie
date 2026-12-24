import {
  AutoMovieGeometryPhysics as Geometry,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieEnvironmentCollisionShape as Shape,
  IAutoMovieCompilerVerdict as Verdict,
} from "@automovie/interface";
import {
  AutoMoviePhysicsClearance,
  AutoMoviePhysicsCompositionContact as Contact,
} from "@automovie/physics";

import { motionFailure } from "../motion/motionFailure";
import { readPhysicalShape } from "../performance/readPhysicalShape";
import { prepareAuditBounds } from "./prepareAuditBounds";

export function assess(
  reader: Reader,
  input: Reader.IInspection,
  samples: readonly number[] = [],
  enclose = prepareAuditBounds(reader, input.interval),
): IAutoMovieResult<Reader.IAssessment, IAutoMovieCompilerFinding, null> {
  const { interval, pair, representation, clearance } = input;
  const { start, end } = interval;
  if (!(start >= reader.interval.start && end <= reader.interval.end && start <= end &&
        clearance >= 0 && clearance <= Number.MAX_VALUE && pair[0] !== pair[1]))
    return motionFailure("motion.inspect", "range", null, "two distinct subjects and a covered interval",
      "Invalid comparison domain or clearance.");

  const bounds = pair.map(enclose);
  const keys = new Set([start, end]);
  for (const bound of bounds)
    if (bound) for (const time of bound.keys) keys.add(time);
  for (const time of samples) keys.add(time);
  if (bounds.some((bound) => !bound)) {
    for (const action of reader.actions) if (pair.includes(action.performer)) {
      keys.add(action.interval.start);
      keys.add(action.interval.end);
      for (const anchor of action.instants) keys.add(anchor.filmSecond);
    }
  }
  const times = [...keys].filter((t) => start <= t && t <= end).sort(
    (a, b) => a - b,
  );
  const seen = new Set<string>();
  const evidence: Reader.IEvidence[] = [];
  const proof: Verdict = { type: "proof", representation };
  const unknown = (reason: string): Verdict => ({
    type: "undecided",
    representation,
    reason,
  });
  let verdict: Verdict = representation === "display"
    ? unknown("A proxy distance does not certify a corrected display surface.")
    : proof;

  function record(
    result: Verdict,
    domain: Reader.IEvidence["domain"],
    a?: Shape,
    b?: Shape,
  ): void {
    if (result.type === "proof") return;
    if (
      verdict.type === "proof" ||
      (result.type === "violation" &&
      verdict.type !== "violation")
    )
      verdict = result;
    if (a && b)
      evidence.push({ shapes: [a.id, b.id], domain, verdict: result });
  }
  function same(a: Shape, b: Shape): boolean {
    if (a.entryId !== b.entryId || a.id !== b.id || a.partId !== b.partId)
      return false;
    const x = a.geometry;
    const y = b.geometry;
    switch (x.kind) {
      case "box":
        return y.kind === "box" &&
        V.equals(x.halfExtents, y.halfExtents);
      case "capsule":
        return y.kind === "capsule" &&
        x.radius === y.radius &&
        x.halfLength === y.halfLength;
      case "sphere":
        return y.kind === "sphere" && x.radius === y.radius;
      case "hull":
        return y.kind === "hull" && x.points.length === y.points.length &&
        x.points.every((p, i) => V.equals(p, y.points[i]!));
      case "ground":
        return false;
    }
  }
  function select(sample: Reader.ISample, id: string): Shape[] {
    let found = false;
    for (let i = 0; i < sample.performers.length; ++i) {
      if (sample.performers[i]!.id === id) {
        found = true;
        break;
      }
    }
    if (!found) return [];
    seen.add(id);
    const out: Shape[] = [];
    for (let i = 0; i < sample.shapes.length; ++i) {
      const s = sample.shapes[i]!;
      if (s.entryId === id) out.push(s);
    }
    return out;
  }
  function matching(actual: Shape[], expected: Shape[]): boolean {
    const len = expected.length;
    if (actual.length !== len) return false;
    let aligned = true;
    for (let i = 0; i < len; ++i) {
      if (!same(expected[i]!, actual[i]!)) {
        aligned = false;
        break;
      }
    }
    if (aligned) return true;
    const byId = new Map<string, Shape>();
    for (let i = 0; i < len; ++i) byId.set(actual[i]!.id, actual[i]!);
    if (byId.size !== len) return false;
    for (let i = 0; i < len; ++i) {
      const a = expected[i]!;
      const b = byId.get(a.id);
      if (!b || !same(a, b)) return false;
    }
    return true;
  }
  const sweeps = new Map<number, ReturnType<typeof Contact.prepareSweep>>();
  type SolidEntry = {
    shape: Shape;
    solid: ReturnType<typeof readPhysicalShape>;
    bounds?: ReturnType<typeof Geometry.preparePhysicalShapeBounds>;
  };
  const solidCache = new Map<string, SolidEntry>();
  const pairDistanceCache = new Map<object, Map<object, ReturnType<typeof Geometry.preparePhysicalShapePairDistance>>>();
  let sweepBoxes = new Float64Array(0);

  function solidEntryOf(shape: Shape): SolidEntry {
    const cached = solidCache.get(shape.id);
    if (cached && same(shape, cached.shape)) return cached;
    const solid = readPhysicalShape(shape);
    const entry: SolidEntry = { shape, solid };
    solidCache.set(shape.id, entry);
    return entry;
  }

  function pairDistanceOf(
    x: NonNullable<ReturnType<typeof readPhysicalShape>>,
    y: NonNullable<ReturnType<typeof readPhysicalShape>>,
  ): ReturnType<typeof Geometry.preparePhysicalShapePairDistance> {
    let row = pairDistanceCache.get(x);
    let fn = row?.get(y);
    if (fn) return fn;
    fn = Geometry.preparePhysicalShapePairDistance(x, y);
    if (!row) pairDistanceCache.set(x, row = new Map());
    row.set(y, fn);
    return fn;
  }

  // hpp-core bc815168 src/continuous-validation/body-pair-collision.cc:70-128,
  // tests/test-continuous-validation.cc:134-153. Each continuous path needs its
  // own speed bound. Boundary values may belong to neither adjacent path.
  function check(
    open: Reader.ISample,
    close: Reader.ISample,
    domain: Reader.IEvidence["domain"],
  ): void {
    const lo = open.filmSecond;
    const hi = close.filmSecond;
    const first = select(open, pair[0]);
    const second = select(open, pair[1]);
    const closing = lo === hi
      ? [first, second]
      : pair.map((id) => select(close, id));
    if (representation === "display") return;
    const spans = lo === hi ? [] : bounds.map((bound) => bound?.cover(lo, hi));
    let changed = false;
    for (const [i, shapes] of [first, second].entries()) {
      const id = pair[i]!;
      const ids = new Set(shapes.map((s) => s.id));
      const openingKey = bounds[i]?.boundaries.get(lo);
      const closingKey = bounds[i]?.boundaries.get(hi);
      const expected = lo === hi
        ? [openingKey?.at]
        : [
            openingKey?.right,
            closingKey?.left,
            spans[i] === null ? null : spans[i]?.shapes,
          ];
      if (!shapes.length || ids.size !== shapes.length ||
          expected.some((list) => list === null || (list !== undefined &&
            (list.length !== ids.size || list.some((key) => !ids.has(key))))) ||
          (lo !== hi && !matching(closing[i]!, shapes))) {
        changed = true;
        record(
          unknown(
            "Unresolved shape membership or geometry for " + id + " at " + lo + ".",
          ),
          domain,
        );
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
      const map = new Map<string, Shape["frame"]>();
      for (let i = 0; i < shapes.length; ++i)
        map.set(shapes[i]!.id, shapes[i]!.frame);
      return map;
    }
    const limits = [index(closing[0]!), index(closing[1]!)];
    const interior = new Map<number, typeof limits | null>();
    function at(t: number) {
      if (t === hi) return limits;
      const known = interior.get(t);
      if (known !== undefined) return known;
      const sample = reader.read({ filmSecond: t });
      const rows = sample.success
        ? [select(sample.value, pair[0]), select(sample.value, pair[1])]
        : null;
      const result = rows && matching(rows[0]!, first) && matching(rows[1]!, second)
        ? [index(rows[0]!), index(rows[1]!)]
        : null;
      interior.set(t, result);
      return result;
    }
    function bind(shapes: Shape[], i: number) {
      const pieces = spans[i]?.pieces;
      const out = new Array<{
        shape: Shape;
        solid: ReturnType<typeof readPhysicalShape>;
        rate: number | null;
        box: Shape["bounds"] | null | undefined;
      }>(shapes.length);
      for (let k = 0; k < shapes.length; ++k) {
        const shape = shapes[k]!;
        const entry = solidEntryOf(shape);
        const solid = entry.solid;
        const piece = pieces?.get(shape.id);
        const rate = lo === hi ? 0 : (piece?.maximumSpeed ?? null);
        // A spatial enclosure remains valid at a straight knee where
        // joint speed is unbounded. Overlapping boxes still need rates.
        const box = !solid
          ? null
          : lo === hi
            ? (entry.bounds ??= Geometry.preparePhysicalShapeBounds(solid))(
                shape.frame,
              )
            : piece?.bounds;
        out[k] = { shape, solid, rate, box };
      }
      return out;
    }
    const left = bind(first, 0);
    const right = bind(second, 1);
    function certify(i: number, j: number) {
      const { shape: a, solid: x, rate: u } = left[i]!;
      const { shape: b, solid: y, rate: v } = right[j]!;
      const distance = x && y ? pairDistanceOf(x, y) : null;
      const result = AutoMoviePhysicsClearance.certify(
        lo,
        hi,
        u,
        v,
        clearance,
        0,
        (filmSecond) => {
          if (!distance) return null;
          if (filmSecond === lo) return distance(a.frame, b.frame);
          const placed = at(filmSecond);
          return placed
            ? distance(placed[0]!.get(a.id)!, placed[1]!.get(b.id)!)
            : null;
        },
      );
      record(result, domain, a, b);
    }
    // An unknown rate still needs both endpoint witnesses. Only a complete
    // swept enclosure can eliminate a pair without a distance query.
    const total = left.length + right.length;
    const needed = 6 * total;
    if (sweepBoxes.length < needed) sweepBoxes = new Float64Array(needed);
    const boxes = sweepBoxes.length === needed
      ? sweepBoxes
      : sweepBoxes.subarray(0, needed);
    let offset = 0;
    for (let i = 0; i < left.length; ++i) {
      const box = left[i]!.box;
      if (!box) {
        for (let a = 0; a < left.length; ++a)
          for (
          let b = 0;
          b < right.length;
          ++b
        )
          certify(a, b);
        return;
      }
      boxes[offset++] = box.min.x - clearance;
      boxes[offset++] = box.min.y - clearance;
      boxes[offset++] = box.min.z - clearance;
      boxes[offset++] = box.max.x + clearance;
      boxes[offset++] = box.max.y + clearance;
      boxes[offset++] = box.max.z + clearance;
    }
    for (let j = 0; j < right.length; ++j) {
      const box = right[j]!.box;
      if (!box) {
        for (let a = 0; a < left.length; ++a)
          for (
          let b = 0;
          b < right.length;
          ++b
        )
          certify(a, b);
        return;
      }
      boxes[offset++] = box.min.x;
      boxes[offset++] = box.min.y;
      boxes[offset++] = box.min.z;
      boxes[offset++] = box.max.x;
      boxes[offset++] = box.max.y;
      boxes[offset++] = box.max.z;
    }
    let sweep = sweeps.get(total);
    if (!sweep) {
      sweep = Contact.prepareSweep(total);
      sweeps.set(total, sweep);
    }
    const candidates: number[] = [];
    sweep(boxes, (i, j) => {
      if (i < left.length && j >= left.length)
        candidates.push(i * right.length + j - left.length);
    });
    for (const key of candidates.sort((a, b) => a - b))
      certify(Math.floor(key / right.length), key % right.length);
  }

  for (const [i, filmSecond] of times.entries()) {
    const next = times[i + 1];
    if (next !== undefined || input.terminal || start === end) {
      const at = reader.read({ filmSecond });
      if (!at.success) return at;
      if (next !== undefined || input.terminal)
        check(at.value, at.value, { filmSecond });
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
