import type { AutoMovieVector3Tuple } from "@automovie/interface";

/*
 * Sum two vectors in the same absolute chart.
 */
export function added(
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}
