import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

/** The last second of a curve, with all its passes. */
export function curveEnd({ times, repeats }: IAutoMovieStagedCurve): number {
  return AutoMovieGeometryCubicPieceOperations.curveKnotSecond(
    times,
    times.length - 1,
    (repeats?.count ?? 1) - 1,
  );
}
