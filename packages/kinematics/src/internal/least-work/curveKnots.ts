import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

/** List the seconds of all knots of a curve through all its passes, each once and rising. */
export function curveKnots(
  { times, repeats }: IAutoMovieStagedCurve,
): number[] {
  const seconds: number[] = [times[0]!];
  for (let pass: number = 0; pass < (repeats?.count ?? 1); ++pass)
    for (let knot: number = 1; knot < times.length; ++knot)
      seconds.push(AutoMovieGeometryCubicPieceOperations.curveKnotSecond(times, knot, pass));
  return seconds;
}
