import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

/**
 * A bound on the speed of a place from a second to its next knot, and that knot.
 *
 * The velocity of a cubic is a quadratic. It never leaves the hull of its three control
 * points, so none of its lengths exceeds the greatest of theirs.
 *
 * @param last Second at which the reading ends, if no knot comes before.
 */
export function targetSpeed(
  curve: IAutoMovieStagedCurve,
  second: number,
  last: number,
): { readonly speed: number; readonly until: number } {
  const { cubicAcceleration, cubicRate, curveKnotSecond, locateCurvePiece } = AutoMovieGeometryCubicPieceOperations;
  const { piece, pass, seconds, outside } = locateCurvePiece(
    curve.times,
    second,
    "right",
    curve.repeats?.count ?? 1,
  );
  if (outside)
    return { speed: 0, until: second < curve.times[0] ? Math.min(last, curve.times[0]) : last };
  const until: number = Math.min(
    last,
    curveKnotSecond(curve.times, piece + 1, pass),
  );
  const length: number = until - second;
  const squares: number[] = [0, 0, 0];
  for (let axis: number = 0; axis < curve.width; ++axis) {
    const at: number = 4 * (curve.width * piece + axis);
    const begin: number = cubicRate(curve.coefficients, at, seconds);
    const middle: number = begin +
      (length /
      2) * cubicAcceleration(curve.coefficients, at, seconds);
    const end: number = cubicRate(curve.coefficients, at, seconds + length);
    [begin, middle, end].forEach((rate: number, point: number): void => {
      squares[point] += rate * rate;
    });
  }
  return { speed: Math.sqrt(Math.max(...squares)), until };
}
