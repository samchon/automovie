import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { sumPieces } from "../motion-addition/sumPieces";

/**
 * The greatest sum of several numbers over time within an interval, and its first second.
 *
 * Between two knots of any of them the sum is one cubic, so it is greatest at an end of a
 * piece or where its rate is 0. No second is tried out. When `limit` is given and the sum
 * of each curve's own maximum over the interval does not exceed `limit`, that upper bound
 * is returned without summing the pieces.
 *
 * @param curves The numbers, all from the begin of the interval to its end or beyond.
 * @param limit Optional threshold below which the exact sum and second are not needed.
 */
export function greatestSum(
  curves: readonly IAutoMovieStagedCurve[],
  { start, end }: IAutoMovieMotionInterval,
  limit: number = -Infinity,
): { readonly sum: number; readonly second: number } {
  const { cubicRange, cubicValue, locateCurvePiece } = AutoMovieGeometryCubicPieceOperations;
  if (curves.length === 0) return { sum: 0, second: start };
  if (start === end) {
    let sum: number = 0;
    for (let i: number = 0; i < curves.length; ++i) {
      const curve: IAutoMovieStagedCurve = curves[i]!;
      const { piece } = locateCurvePiece(curve.times, start, "right");
      sum += cubicValue(curve.coefficients, 4 * piece, start - curve.times[piece]!);
    }
    return { sum, second: start };
  }
  if (curves.length === 1) return curveGreatest(curves[0]!, start, end);

  let allConstant: boolean = true;
  let constantSum: number = 0;
  for (let i: number = 0; i < curves.length; ++i) {
    const value: number | null = constantValueOn(curves[i]!, start, end);
    if (value === null) {
      allConstant = false;
      break;
    }
    constantSum += value;
  }
  if (allConstant) return { sum: constantSum, second: start };

  if (limit > -Infinity) {
    let upper: number = 0;
    for (let i: number = 0; i < curves.length; ++i)
      upper += curveGreatest(curves[i]!, start, end).sum;
    if (upper <= limit) return { sum: upper, second: start };
  }

  const { times, coefficients }: IAutoMovieStagedCurve = sumPieces(curves, [
    start,
    end,
  ]);
  let greatest: { readonly sum: number; readonly second: number } = {
    sum: -Infinity,
    second: start,
  };
  for (
    let piece: number = 0;
    piece < times.length - 1 && times[piece]! <= end;
    ++piece
  ) {
    const { greatest: sum, greatestAt }: AutoMovieGeometryCubicPieceOperations.ICubicRange =
      cubicRange(
        coefficients,
        4 * piece,
        0,
        Math.min(end, times[piece + 1]!) - times[piece]!,
      );
    if (sum > greatest.sum)
      greatest = { sum, second: times[piece]! + greatestAt };
  }
  return greatest;
}

/** First piece index overlapping `[start, end]`, or the piece count when none overlaps. */
function firstPiece(times: Float64Array, start: number): number {
  let lo: number = 0;
  let hi: number = times.length - 1;
  while (lo < hi) {
    const mid: number = (lo + hi) >>> 1;
    if (times[mid + 1]! <= start) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** Constant value of a curve over `[start, end]`, or `null` if it varies. */
function constantValueOn(
  { times, coefficients }: IAutoMovieStagedCurve,
  start: number,
  end: number,
): number | null {
  const pieceCount: number = times.length - 1;
  let value: number | undefined;
  for (let piece: number = firstPiece(times, start); piece < pieceCount; ++piece) {
    if (times[piece]! >= end) break;
    const base: number = 4 * piece;
    if (
      coefficients[base + 1] !== 0 ||
      coefficients[base + 2] !== 0 ||
      coefficients[base + 3] !== 0
    )
      return null;
    const c0: number = coefficients[base]!;
    if (value === undefined) value = c0;
    else if (value !== c0) return null;
  }
  return value ?? null;
}

/** Greatest value and first second of a single curve over `[start, end]`. */
function curveGreatest(
  { times, coefficients }: IAutoMovieStagedCurve,
  start: number,
  end: number,
): { readonly sum: number; readonly second: number } {
  const { cubicRange } = AutoMovieGeometryCubicPieceOperations;
  const pieceCount: number = times.length - 1;
  let sum: number = -Infinity;
  let second: number = start;
  for (let piece: number = firstPiece(times, start); piece < pieceCount; ++piece) {
    const t0: number = times[piece]!;
    if (t0 >= end) break;
    const t1: number = times[piece + 1]!;
    const from: number = start > t0 ? start - t0 : 0;
    const to: number = (end < t1 ? end : t1) - t0;
    const base: number = 4 * piece;
    if (
      coefficients[base + 1] === 0 &&
      coefficients[base + 2] === 0 &&
      coefficients[base + 3] === 0
    ) {
      const c0: number = coefficients[base]!;
      if (c0 > sum) {
        sum = c0;
        second = t0 + from;
      }
      continue;
    }
    const range = cubicRange(coefficients, base, from, to);
    if (range.greatest > sum) {
      sum = range.greatest;
      second = t0 + range.greatestAt;
    }
  }
  return { sum, second };
}
