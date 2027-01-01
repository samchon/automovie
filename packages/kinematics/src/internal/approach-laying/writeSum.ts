import { AutoMovieGeometryCubicPieceOperations, AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieStagedCurve, IAutoMovieWorkObserver } from "@automovie/interface";

import { isOneSecond } from "../curve-writing/isOneSecond";
import { withPoseScratch } from "../pose-solve/withPoseScratch";
import type { ICurveTerm } from "./ICurveTerm";
import { placeRunOut } from "./placeRunOut";
import { sumTerms } from "./sumTerms";

/**
 * Write a sum of terms as one curve of cubics, whose knots are those of all terms.
 *
 * The value of a piece is counted from the last anchor before it. A term that is over
 * there or has not begun then adds nothing, and a later piece keeps its numbers when an
 * earlier movement changes.
 *
 * A bend that a term has at an anchor is calculated from the begin and the length of that term and can
 * miss the anchor by rounding. Both name one instant, so the curve gets one knot there. A second knot
 * would leave a piece with a length of rounding, whose rates mean nothing.
 *
 * @param anchors Seconds in rising order at which the value is known, the begin first.
 * @param stop Seconds in which it comes to rest behind the last anchor, or `null` when the
 *   terms run on as they are.
 * @param work Charged the knots before they are ordered, and the numbers of each sum before it is changed or
 *   read. The tree of sums is reserved while it is in use.
 */
export function writeSum(
  kind: IAutoMovieStagedCurve["kind"],
  anchors: readonly { readonly second: number; readonly value: Float64Array }[],
  placed: readonly ICurveTerm[],
  stop: number | null,
  work?: IAutoMovieWorkObserver,
): IAutoMovieStagedCurve {
  return withPoseScratch(work, (allocate) => sumUp(kind, anchors, placed, stop, work, allocate));
}

function sumUp(
  kind: IAutoMovieStagedCurve["kind"],
  anchors: readonly { readonly second: number; readonly value: Float64Array }[],
  placed: readonly ICurveTerm[],
  stop: number | null,
  work: IAutoMovieWorkObserver | undefined,
  allocate: (size: number) => Float64Array,
): IAutoMovieStagedCurve {
  work?.debit("operations", anchors.length + placed.reduce((sum, { times }) => sum + times.length, 0));
  const terms: readonly ICurveTerm[] = joinBends(anchors, placed, allocate);
  const width = anchors[0]!.value.length as IAutoMovieStagedCurve["width"];
  const [start, last] = [anchors[0]!.second, anchors.at(-1)!.second];
  const bends = new Map<number, number[]>();
  for (const { second } of anchors) bends.set(second, []);
  const sources = terms.map(({ times, coefficients, sizes }, index) => {
    // Index by occurrence. Two equal terms still contribute twice.
    let previous: number | undefined;
    for (const knot of times) {
      const second = Math.max(start, knot);
      if (second === previous || (stop !== null && second > last)) continue;
      previous = second;
      const list = bends.get(second);
      if (list) list.push(index);
      else bends.set(second, [index]);
    }
    return { times, coefficients, sizes };
  });
  const times = [...bends.keys()].sort((a, b) => a - b);
  const coefficients: number[] = [];

  // A leaf is one term. Keep each sum at the bend where it last changed.
  // Replacing a leaf rebuilds only its ancestors, without subtracting rounded
  // derivatives from the previous sum or visiting every overlapping term.
  const { locateCurvePiece, restartCubicPiece } = AutoMovieGeometryCubicPieceOperations;
  let base = 1;
  let levels = 1;
  for (; base < terms.length; base *= 2) ++levels;
  const stride = 4 * width;
  const tree = allocate(2 * base * stride);
  const since = allocate(2 * base);
  const part = new Float64Array(4);
  const finished: number[] = [];
  const replace = (index: number, second: number, clear: boolean): void => {
    work?.debit("operations", levels * width);
    let node = base + index;
    const offset = node * stride;
    since[node] = second;
    if (clear) tree.fill(0, offset, offset + stride);
    else {
      const { times, coefficients, sizes } = sources[index]!;
      const spot = locateCurvePiece(times, second, "right");
      restartCubicPiece(part, 0, coefficients, 4 * spot.piece, spot.seconds);
      // Before the first knot this term holds its initial value. Only its
      // change from that value belongs to the advance.
      part[0] = part[0]! - coefficients[0]!;
      if (spot.outside) {
        part.fill(0, 1);
        finished.push(index);
      }
      for (let c = 0; c < width; ++c)
        for (let order = 0; order < 4; ++order)
          tree[offset + 4 * c + order] = part[order] === 0 ? 0 : sizes[c]! * part[order]!;
    }
    while (node > 1) {
      const other = node % 2 === 0 ? node + 1 : node - 1;
      const parent = Math.floor(node / 2);
      for (let c = 0; c < width; ++c) {
        restartCubicPiece(part, 0, tree, other * stride + 4 * c, second - since[other]!);
        for (let order = 0; order < 4; ++order) {
          const k = 4 * c + order;
          tree[parent * stride + k] = tree[node * stride + k]! + part[order]!;
        }
      }
      since[parent] = second;
      node = parent;
    }
  };

  const before = new Float64Array(width);
  let anchor = 0;
  for (const second of times.slice(0, -1)) {
    for (const index of bends.get(second)!) replace(index, second, false);
    if (anchors[anchor + 1]?.second === second) ++anchor;
    const from = anchors[anchor]!;
    if (from.second === second) {
      for (const index of finished) replace(index, second, true);
      finished.length = 0;
    }
    work?.debit("operations", width);
    for (let c = 0; c < width; ++c) {
      restartCubicPiece(part, 0, tree, stride + 4 * c, second - since[1]!);
      if (from.second === second) before[c] = part[0]!;
      coefficients.push(from.value[c]! + (part[0]! - before[c]!), part[1]!, part[2]!, part[3]!);
    }
  }
  if (stop !== null && terms.some((term) => term.times.at(-1)! > last)) {
    const rest = placeRunOut(last, stop, sumTerms(sources, width, last, "left").rates);
    const from = anchors.at(-1)!.value;
    for (const offset of [0, 4]) {
      times.push(rest.times[offset / 4 + 1]!);
      for (let c = 0; c < width; ++c)
        for (let order = 0; order < 4; ++order)
          coefficients.push((order === 0 ? from[c]! : 0) + rest.sizes[c]! * rest.coefficients[offset + order]!);
    }
  }
  return {
    kind,
    width,
    times: Float64Array.from(times),
    coefficients: Float64Array.from(coefficients),
  };
}

/** Give the bends of all terms that name one instant one second, that of an anchor where there is one. */
function joinBends(
  anchors: readonly { readonly second: number }[],
  terms: readonly ICurveTerm[],
  allocate: (size: number) => Float64Array,
): readonly ICurveTerm[] {
  const named: Map<number, number> = new Map();
  let next: number = 0;
  let bend: number | undefined;
  for (const second of terms.flatMap(({ times }) => [...times]).sort((a, b) => a - b)) {
    while (next < anchors.length && anchors[next]!.second < second) ++next;
    const instant: number | undefined = [anchors[next]?.second, anchors[next - 1]?.second, bend].find(
      (one) => one !== undefined && isOneSecond(one, second),
    );
    if (instant === undefined) bend = second;
    named.set(second, instant ?? second);
  }
  return terms.map((term) => {
    if (term.times.every((second) => named.get(second) === second)) return term;
    const times = term.times.map((second) => named.get(second)!);
    // Adjacent representations of a bend have no intervening instant.
    // For a wider move the polynomial still counts from its original
    // origin, even when the common bend precedes it.
    let shifted: Float64Array | undefined;
    const { coefficients, sizes } = term;
    for (let i = 1; i < times.length - 1; ++i) {
      const from = term.times[i]!;
      const to = times[i]!;
      if (from === to || AutoMovieGeometryMath.adjacentFloat64(from, to > from) === to) continue;
      if (!shifted) {
        shifted = allocate(coefficients.length);
        shifted.set(coefficients);
      }
      AutoMovieGeometryCubicPieceOperations.restartCubicPiece(shifted, 4 * i, coefficients, 4 * i, to - from);
    }
    return { times, coefficients: shifted ?? coefficients, sizes };
  });
}
