import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Point and unit tangent of a curve at one station. */
export interface ICurvePlace {
  readonly point: AutoMovieVector3Tuple;
  readonly tangent: AutoMovieVector3Tuple;
}
