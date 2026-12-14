import type { IAutoMovieVector3 } from "@automovie/interface";

/** Measure the distance between two points in the XZ plane. */
export function horizontalDistance(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
): number {
  return Math.hypot(a.x - b.x, a.z - b.z);
}
