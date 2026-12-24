import { AutoMovieGeometryCubicPieceOperations as Cubic } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

/** The seconds of all knots of a curve, those of its later passes too. */
export function listCurveKnots(
  { times, repeats }: IAutoMovieStagedCurve,
): number[] {
  const seconds: number[] = [];
  for (let pass: number = 0; pass < (repeats?.count ?? 1); ++pass)
    for (let knot: number = 0; knot < times.length; ++knot)
      seconds.push(Cubic.curveKnotSecond(times, knot, pass));
  return seconds;
}
