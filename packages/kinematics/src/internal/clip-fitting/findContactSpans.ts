import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMath,
  AutoMovieGeometryOutwardIntervalOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieClipContactFound,
  IAutoMovieMotionInterval,
} from "@automovie/interface";

import type { IContactPiece } from "./IContactPiece";
import { classifyContactPolynomial } from "./classifyContactPolynomial";

type Range = AutoMovieGeometryOutwardIntervalOperations.IOutwardInterval;
type Bounds = ReturnType<IContactPiece["read"]>;
type Decision = "inside" | "outside" | "open";

interface ISpan extends IAutoMovieMotionInterval {
  readonly arrives: number;
  begin: Range;
  finish: Range;
  end: number;
  cutAfter: boolean;
}

/** Compare the full relative speed without squaring a large or tiny threshold. */
function decide(bounds: Bounds, distance: number, speed: number, affine?: boolean): Decision {
  if (bounds === null) return "open";
  const [height] = bounds;
  if (height[0] > distance || height[1] < -distance) return "outside";
  if (affine === false) return "outside";
  if (affine) return height[0] >= -distance && height[1] <= distance ? "inside" : "open";
  let count: number = 0;
  let slow: boolean = true;
  for (let i: number = 1; i < 4; ++i) {
    const [lo, hi] = bounds[i]!;
    if (lo > speed || hi < -speed) return "outside";
    if (lo < -speed || hi > speed) slow = false;
    if (lo !== 0 || hi !== 0) ++count;
  }
  if (count > 1 && speed > 0 && speed < Infinity) {
    let squared: Range = [0, 0];
    for (let i: number = 1; i < 4; ++i) {
      const [lo, hi] = bounds[i]!;
      if (lo === 0 && hi === 0) continue;
      const magnitude: Range = [Math.max(0, lo, -hi), Math.min(speed, Math.max(-lo, hi))];
      const ratio: Range = AutoMovieGeometryOutwardIntervalOperations.divideOutwardIntervals(magnitude, [speed, speed]);
      squared = AutoMovieGeometryOutwardIntervalOperations.addOutwardIntervals(squared, AutoMovieGeometryOutwardIntervalOperations.multiplyOutwardIntervals(ratio, ratio));
    }
    if (squared[0] > 1) return "outside";
    if (squared[1] > 1 && bounds[1][0] === bounds[1][1] &&
        bounds[2][0] === bounds[2][1] && bounds[3][0] === bounds[3][1]) {
      // Resolve a constant speed at the inclusive threshold once. A finer
      // clock could never distinguish the rounded sum of these squares.
      const [, [x], [y], [z]] = bounds;
      const difference = AutoMovieGeometryBinary64Operations.binary64SumProductsSign([[x, x], [y, y], [z, z], [-speed, speed]]);
      if (difference === undefined) return "open";
      if (difference > 0) return "outside";
    } else slow = slow && squared[1] <= 1;
  }
  return slow && height[0] >= -distance && height[1] <= distance ? "inside" : "open";
}

/** Locate the edge used for duration decisions independently of the displayed clock. */
function crossing(
  piece: IContactPiece, lo: number, hi: number, entering: boolean, distance: number,
): Range {
  const { origin: start = piece.start, affine } = piece;
  if (affine && affine.delta[1] !== 0 && distance < Infinity) {
    const dy = affine.delta[1]!;
    const level = (dy > 0) === entering ? -distance : distance;
    // Keep the unrounded numerator and denominator for comparing clock values.
    const sign = (t: number) => AutoMovieGeometryBinary64Operations.binary64SumProductsSign([
      [t, dy], [-start, dy], [affine.height, affine.duration], [-level, affine.duration],
    ]);
    const t = Math.min(hi, Math.max(lo, start + (level - affine.height) / dy * affine.duration));
    const side = sign(t);
    if (side === 0) return [t, t];
    if (side !== undefined) {
      const up = (side < 0) === (dy > 0);
      if (up ? t < hi : t > lo) {
        const other = AutoMovieGeometryMath.adjacentFloat64(t, up);
        const across = sign(other);
        if (across === 0) return [other, other];
        if (across === -side) return up ? [t, other] : [other, t];
      }
    }
  }
  return [lo, hi];
}

/** Compare a difference without rounding the subtraction at a duration threshold. */
function compare(a: number, b: number, threshold: number): number {
  if (threshold === Infinity) return -1;
  return AutoMovieGeometryBinary64Operations.binary64SumProductsSign([[a], [-b], [-threshold]]) ?? 0;
}

/**
 * Subdivide only inconclusive source intervals. Opposite witnesses locate
 * an edge to the clock tolerance. Equal witnesses cannot rule out a second
 * transition in an unresolved interval, so report it separately.
 */
export function findContactSpans(
  { speed, distance, gap, least }: IAutoMovieClipContactFound,
  pieces: Iterable<IContactPiece>,
  time: number,
  undecided: (before: number, after: number) => void,
): readonly ISpan[] {
  const spans: ISpan[] = [];
  // Refine only the two edges whose uncertainty straddles a decision.
  const refinements = new Map<Range, () => Range>();
  const lines = new Map<Range, NonNullable<IContactPiece["affine"]>>();
  const refine = (range: Range): Range => refinements.get(range)?.() ?? range;
  let previous: ((second: number) => Bounds) | undefined;
  let barrier: number = 0;
  let enteringSlope: number | undefined;
  for (const piece of pieces) {
    const { start, end, read, cut } = piece;
    if (cut) barrier = spans.length;
    const line = piece.affine;
    const sign = line && speed < Infinity ? AutoMovieGeometryBinary64Operations.binary64SumProductsSign([
      ...line.delta.map((v) => [v, v]), [-speed, speed, line.duration, line.duration],
    ]) : undefined;
    const classify = (bounds: Bounds) => decide(bounds, distance, speed, sign === undefined ? undefined : sign <= 0);
    const samples: Map<number, Bounds> = new Map();
    const at = (second: number): Bounds => {
      if (!samples.has(second)) samples.set(second, read(second, second));
      return samples.get(second)!;
    };
    let from = start;
    let begin: Range = [start, start];
    const enter = (t: number, range: Range = [t, t]): void => {
      from = t;
      begin = range;
    };
    const append = (to: number, finish: Range = [to, to]): void => {
      if (from >= to || begin[0] >= finish[1]) return;
      if (begin[1] >= finish[0]) {
        begin = refine(begin);
        finish = refine(finish);
      }
      if (begin[1] >= finish[0]) {
        undecided(begin[0], finish[1]);
        return;
      }
      const cutAfter = piece.cutAfter && to === end;
      const last = spans.at(-1);
      if (last && spans.length > barrier) {
        if (compare(begin[1], last.finish[0], gap) > 0 && compare(begin[0], last.finish[1], gap) <= 0) {
          begin = refine(begin);
          last.finish = refine(last.finish);
        }
        if (compare(begin[1], last.finish[0], gap) <= 0) {
          // A key inside one short monotone crossing splits the two
          // witnesses across pieces. Keep the same pair of roots as
          // when the entire crossing was in one open clock interval.
          if (line && enteringSlope && Math.sign(line.delta[1]!) === enteringSlope &&
              begin[0] === last.finish[1] && to < end && finish[1] - last.begin[0] <= time) {
            spans[spans.length - 1] = {
              ...last, start: last.begin[0] + (last.begin[1] - last.begin[0]) / 2,
              end: finish[0] + (finish[1] - finish[0]) / 2, finish, cutAfter,
            };
            return;
          }
          if (!line || Math.sign(line.delta[1]!) !== enteringSlope) enteringSlope = undefined;
          last.end = to;
          last.finish = finish;
          last.cutAfter = cutAfter;
          return;
        }
        if (compare(begin[0], last.finish[1], gap) <= 0)
          undecided(last.finish[0], begin[1]);
      }
      const incoming: Bounds = from === start
        ? previous && !cut ? previous(from) : null
        : at(from);
      const normal: Range | undefined = incoming?.[2];
      const arrives: number = normal ? Math.max(0, -(normal[0] / 2 + normal[1] / 2)) : 0;
      enteringSlope = line && from > start ? Math.sign(line.delta[1]!) : undefined;
      spans.push({ start: from, end: to, begin, finish, arrives, cutAfter });
    };
    let open: number | undefined;
    let stopped: number | undefined;
    let broken: boolean = false;
    let stopEnd: number = end;
    let inside: boolean | undefined;
    const witness = (second: number, hit: boolean): void => {
      if (open !== undefined && broken) {
        // Neither a singular transform nor an exhausted search establishes
        // continuity. Keep both certified sides and report the entire gap.
        undecided(open, second);
        if (inside) append(open);
        barrier = spans.length;
        enter(second);
        broken = false;
        open = undefined;
        stopped = undefined;
      } else if (open !== undefined) {
        const prior: boolean = inside ?? (classify(at(start)) === "inside");
        const lo: number = stopped ?? open;
        const hi: number = stopped === undefined ? second : stopEnd;
        const edge: number = lo + (hi - lo) / 2;
        if (!prior && !hit && line && line.delta[1] !== 0 && sign !== undefined && sign <= 0) {
          // The whole crossing can fit inside a single clock interval. Two
          // ordered, disjoint level enclosures prove a positive duration.
          const first = crossing(piece, open, second, true, distance);
          const last = crossing(piece, open, second, false, distance);
          if (first[1] < last[0]) {
            enter(first[0] + (first[1] - first[0]) / 2, first);
            append(last[0] + (last[1] - last[0]) / 2, last);
          } else undecided(open, second);
        } else if (prior !== hit) {
          if (stopped !== undefined || second - open > 2 * time) undecided(lo, hi);
          const root = crossing(piece, lo, hi, hit, distance);
          if (line && (root[0] !== lo || root[1] !== hi)) lines.set(root, line);
          if (hit) enter(edge, root);
          else append(edge, root);
        } else {
          undecided(lo, hi);
          // Two endpoint hits with no certified interior cannot establish a hold.
          if (inside === undefined) enter(second);
        }
        open = undefined;
        stopped = undefined;
      } else if (inside === true && !hit) append(second);
      else if (inside !== true && hit) enter(second);
      inside = hit;
    };
    // A translation cubic has at most six height roots and four squared-speed
    // roots. Allow both incident boxes per root at every clock depth. On a
    // non-polynomial piece this is a work limit only, never an exclusion proof.
    let splits: number | undefined;
    // An isolated root cannot be a hold. A polynomial vanishing for any
    // positive length would vanish identically, even on a redundant key.
    const pending: number[] = distance === 0 && piece.leavesPlane ? [] : [end];
    let left: number = start;
    while (pending.length) {
      const right: number = pending.pop()!;
      const bounds: Bounds = read(left, right);
      let decision: Decision = classify(bounds);
      const exact = decision === "open" && right - left <= time && bounds
        ? classifyContactPolynomial(piece, left, right, distance, speed) : undefined;
      if (exact === "inside" || exact === "outside") decision = exact;
      if (typeof exact === "object") {
        // All but one predicate hold on this open interval. The remaining
        // one has a unique interior root, independently of endpoint ties.
        const lo = left;
        const hi = right;
        witness(lo, exact.before);
        const middle = lo + (hi - lo) / 2;
        const edge: Range = exact.sign(middle) === 0 ? [middle, middle] : [lo, hi];
        if (edge[0] !== edge[1]) refinements.set(edge, () => {
          let a = lo;
          let b = hi;
          for (;;) {
            const t = a + (b - a) / 2;
            if (t === a || t === b) break;
            const side = exact.sign(t);
            if (side === undefined) break;
            if (!side) return [t, t];
            if ((side < 0) === exact.before) a = t;
            else b = t;
          }
          return [a, b];
        });
        if (exact.before) append(middle, edge);
        else enter(middle, edge);
        inside = !exact.before;
        left = hi;
        continue;
      }
      if (decision === "open") {
        const middle: number = left + (right - left) / 2;
        if (splits === undefined) {
          let depth: number = 0;
          for (let width: number = end - start; width > time; width /= 2) ++depth;
          splits = 2 * (6 + 4) * Math.max(1, depth);
        }
        if (!piece.fixed && (right - left > time || exact === "split") && middle > left && middle < right && splits > 0) {
          --splits;
          pending.push(right, middle);
          continue;
        }
        // Opposite endpoint witnesses alone cannot distinguish one
        // crossing from three. Certify the other gate throughout.
        const monotone = bounds && (
          ((bounds[2][0] > 0 || bounds[2][1] < 0) &&
            (bounds[0][0] >= -distance || bounds[0][1] <= distance) &&
            decide(bounds, Infinity, speed) === "inside") ||
          (bounds[0][0] >= -distance && bounds[0][1] <= distance && piece.speedMonotone?.(left, right)));
        if ((!line && !monotone) || exact === "split" || bounds === null || (right - left > time && middle > left && middle < right))
          broken = true;
        if (right - left > time && (stopped === undefined || inside === false)) {
          stopped = left;
          stopEnd = right;
        }
        open ??= left;
      } else witness(left, decision === "inside");
      left = right;
    }
    if (open !== undefined) witness(end, classify(at(end)) === "inside");
    if (inside) append(end);
    if (piece.uncertainCut) undecided(end, end);
    previous = at;
  }
  return spans.filter((span) => {
    let { begin, finish } = span;
    if (compare(finish[0], begin[1], least) < 0 && compare(finish[1], begin[0], least) >= 0) {
      const line = lines.get(begin);
      if (line && line === lines.get(finish) && least < Infinity && distance < Infinity) {
        const sign = AutoMovieGeometryBinary64Operations.binary64SumProductsSign([[2, distance, line.duration], [-least, Math.abs(line.delta[1]!)]]);
        if (sign !== undefined) return sign >= 0;
      }
      begin = refine(begin);
      finish = refine(finish);
      span.begin = begin;
      span.finish = finish;
    }
    if (compare(finish[0], begin[1], least) >= 0) return true;
    if (compare(finish[1], begin[0], least) >= 0) undecided(begin[0], finish[1]);
    return false;
  });
}
