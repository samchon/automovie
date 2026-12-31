import type { IAutoMovieNaturalCubicSpline } from "@automovie/interface";

/** Admitted stations of a curved axis with the spline of each coordinate. */
export interface ICurvedPath {
  readonly stations: readonly number[];
  readonly splines: readonly [
    IAutoMovieNaturalCubicSpline,
    IAutoMovieNaturalCubicSpline,
    IAutoMovieNaturalCubicSpline,
  ];
}
