import type { IAutoMovieVector3 } from "@automovie/interface";

/** Measure the three-dimensional distance between world points in metres. */
export function spatialDistance(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
): number {
  return Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
}
