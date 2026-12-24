import {
  AutoMovieGeometryMath,
  AutoMovieGeometryCubicPieceOperations as Cubic,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

/** Share of its size by which a value that does not change may differ through rounding. */
const ROUNDING: number = AutoMovieGeometryMath.pow(2, -40);

/** Whether any component of a curve changes within an interval. */
export function changesDuring(
  { times, coefficients, width, repeats }: IAutoMovieStagedCurve,
  { start, end }: IAutoMovieMotionInterval,
): boolean {
  if (repeats?.rise.some((rise) => rise !== 0)) return true;
  const last: number = times.length - 2;
  for (let c: number = 0; c < width; ++c) {
    let least: number = Infinity;
    let greatest: number = -Infinity;
    for (let piece: number = 0; piece <= last; ++piece) {
      const begin: number = times[piece]!;
      const length: number = times[piece + 1]! - begin;
      // The first and the last piece are read too where the interval lies outside the curve.
      if (
        !repeats &&
        ((piece < last &&
        begin + length <= start) ||
        (piece > 0 &&
        begin >= end))
      )
        continue;
      const from: number = repeats
        ? 0
        : Math.min(length, Math.max(0, start - begin));
      const to: number = repeats
        ? length
        : Math.min(length, Math.max(from, end - begin));
      const range = Cubic.cubicRange(
        coefficients,
        4 * (width * piece + c),
        from,
        to,
      );
      least = Math.min(least, range.least);
      greatest = Math.max(greatest, range.greatest);
    }
    if (
      greatest - least >
      ROUNDING * Math.max(1, Math.abs(least), Math.abs(greatest))
    )
      return true;
  }
  return false;
}
