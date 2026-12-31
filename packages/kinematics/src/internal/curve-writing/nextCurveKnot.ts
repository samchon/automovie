import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

/**
 * First knot strictly after a second, or Infinity when the curve never bends again.
 * At a seam the reader uses the start of the next pass. Computing the end
 * of the previous pass instead can round to a different second.
 */
export function nextCurveKnot(
  { times, repeats }: IAutoMovieStagedCurve,
  second: number,
): number {
  const last = times.length - 1;
  const count = repeats?.count ?? 1;
  if (second < times[0]!) return times[0]!;
  const { pass, piece, outside } = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(
    times,
    second,
    "right",
    count,
  );
  if (outside) return Infinity;
  return piece + 1 === last && pass + 1 < count
    ? AutoMovieGeometryCubicPieceOperations.curveKnotSecond(times, 0, pass + 1)
    : AutoMovieGeometryCubicPieceOperations.curveKnotSecond(times, piece + 1, pass);
}
