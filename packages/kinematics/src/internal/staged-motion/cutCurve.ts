import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { curveValue } from "./curveValue";
import { holdValue } from "./holdValue";
import { unrollCurve } from "./unrollCurve";

/**
 * Leave of a curve what lies inside an interval, with the same values there up to the
 * rounding of one shift.
 *
 * A curve that lies outside keeps the value of its nearer end, as a player reads it. An
 * interval without an end on one side cuts nothing there.
 */
export function cutCurve(
  curve: IAutoMovieStagedCurve,
  during: IAutoMovieMotionInterval,
): IAutoMovieStagedCurve {
  const { start, end } = during;
  const { kind, width, times, coefficients } = unrollCurve(curve, during);
  const pieces: number = times.length - 1;
  if (start >= end || start >= times[pieces]!)
    return holdValue(kind, curveValue(curve, start, "right"), { start, end: end < Infinity ? end : start });
  if (end <= times[0]!)
    return holdValue(kind, curveValue(curve, end, "left"), { start: start > -Infinity ? start : end - 1, end });
  const size: number = 4 * width;
  let first: number = 0;
  while (times[first + 1]! <= start) ++first;
  let last: number = first + 1;
  while (last < pieces && times[last]! < end) ++last;
  const knots: Float64Array = times.slice(first, last + 1);
  const cut: Float64Array = coefficients.slice(size * first, size * last);
  if (knots[0]! < start) {
    for (let own: number = 0; own < size; own += 4)
      AutoMovieGeometryCubicPieceOperations.restartCubicPiece(cut, own, cut, own, start - knots[0]!);
    knots[0] = start;
  }
  if (knots[knots.length - 1]! > end) knots[knots.length - 1] = end;
  return { kind, width, times: knots, coefficients: cut };
}
