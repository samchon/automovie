import type { AutoMovieVector2Tuple } from "@automovie/interface";

/**
 * One decoded contour point and whether it lies on the curve.
 */
export interface IOutlinePoint {
  point: AutoMovieVector2Tuple;
  on: boolean;
}
