import type { AutoMovieVector3Tuple } from "@automovie/interface";

export function dist(
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}
