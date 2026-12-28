import {
  AutoMovieGeometryBinary64Operations as Binary,
  AutoMovieGeometryOutwardIntervalOperations as O,
} from "@automovie/geometry";
import type {
  IAutoMovieClipContactFound,
  IAutoMovieMotionInterval,
} from "@automovie/interface";

import type { IContactPiece } from "./IContactPiece";

type Range = O.IOutwardInterval;
type Bounds = ReturnType<IContactPiece["read"]>;
type Decision = "inside" | "outside" | "open";

interface ISpan extends IAutoMovieMotionInterval {
  readonly arrives: number;
  end: number;
  cutAfter: boolean;
}

/** Compare the full relative speed without squaring a large or tiny threshold. */
function decide(bounds: Bounds, distance: number, speed: number): Decision {
  if (bounds === null) return "open";
  const [height] = bounds;
  if (height[0] > distance || height[1] < -distance) return "outside";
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
      const ratio: Range = O.divideOutwardIntervals(magnitude, [speed, speed]);
      squared = O.addOutwardIntervals(squared, O.multiplyOutwardIntervals(ratio, ratio));
    }
    if (squared[0] > 1) return "outside";
    if (squared[1] > 1 && bounds[1][0] === bounds[1][1] &&
        bounds[2][0] === bounds[2][1] && bounds[3][0] === bounds[3][1]) {
      // Resolve a constant speed at the inclusive threshold once. A finer
      // clock could never distinguish the rounded sum of these squares.
      const [, [x], [y], [z]] = bounds;
      const difference = Binary.binary64SumProductsSign([[x, x], [y, y], [z, z], [-speed, speed]]);
      if (difference === undefined) return "open";
      if (difference > 0) return "outside";
    } else slow = slow && squared[1] <= 1;
  }
  return slow && height[0] >= -distance && height[1] <= distance ? "inside" : "open";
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
  let previous: ((second: number) => Bounds) | undefined;
  let barrier: number = 0;
  for (const piece of pieces) {
    const { start, end, read, cut } = piece;
    if (cut) barrier = spans.length;
    const samples: Map<number, Bounds> = new Map();
    const at = (second: number): Bounds => {
      if (!samples.has(second)) samples.set(second, read(second, second));
      return samples.get(second)!;
    };
    const append = (from: number, to: number): void => {
      if (from >= to) return;
      const cutAfter: boolean = piece.cutAfter && to === end;
      const last: ISpan | undefined = spans.at(-1);
      if (last && spans.length > barrier && from - last.end <= gap) {
        last.end = to;
        last.cutAfter = cutAfter;
        return;
      }
      const incoming: Bounds = from === start
        ? previous && !cut ? previous(from) : null
        : at(from);
      const normal: Range | undefined = incoming?.[2];
      const arrives: number = normal ? Math.max(0, -(normal[0] / 2 + normal[1] / 2)) : 0;
      spans.push({ start: from, end: to, arrives, cutAfter });
    };
    let open: number | undefined;
    let stopped: number | undefined;
    let broken: boolean = false;
    let stopEnd: number = end;
    let inside: boolean | undefined;
    let from: number = start;
    const witness = (second: number, hit: boolean): void => {
      if (open !== undefined && broken) {
        // Neither a singular transform nor an exhausted search establishes
        // continuity. Keep both certified sides and report the entire gap.
        undecided(open, second);
        if (inside) append(from, open);
        barrier = spans.length;
        from = second;
        broken = false;
        open = undefined;
        stopped = undefined;
      } else if (open !== undefined) {
        const prior: boolean = inside ?? (decide(at(start), distance, speed) === "inside");
        const lo: number = stopped ?? open;
        const hi: number = stopped === undefined ? second : stopEnd;
        const edge: number = lo + (hi - lo) / 2;
        if (stopped !== undefined || hit === prior || second - open > 2 * time)
          undecided(lo, hi);
        if (prior && !hit) append(from, edge);
        if (!prior && hit) from = edge;
        open = undefined;
        stopped = undefined;
      } else if (inside === true && !hit) append(from, second);
      else if (inside !== true && hit) from = second;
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
      const decision: Decision = decide(bounds, distance, speed);
      if (decision === "open") {
        const middle: number = left + (right - left) / 2;
        if (splits === undefined) {
          let depth: number = 0;
          for (let width: number = end - start; width > time; width /= 2) ++depth;
          splits = 2 * (6 + 4) * depth;
        }
        if (!piece.fixed && right - left > time && middle > left && middle < right && splits > 0) {
          --splits;
          pending.push(right, middle);
          continue;
        }
        if (bounds === null || (right - left > time && middle > left && middle < right))
          broken = true;
        if (right - left > time && (stopped === undefined || inside === false)) {
          stopped = left;
          stopEnd = right;
        }
        open ??= left;
      } else witness(left, decision === "inside");
      left = right;
    }
    if (open !== undefined) witness(end, decide(at(end), distance, speed) === "inside");
    if (inside) append(from, end);
    previous = at;
  }
  return spans.filter(({ start, end }) => end - start >= least);
}
