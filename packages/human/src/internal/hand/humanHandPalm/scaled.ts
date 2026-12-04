import type { AutoMovieVector3Tuple } from "@automovie/interface";

/*
 * Scale a vector uniformly in the same chart.
 */
export function scaled(
  p: AutoMovieVector3Tuple,
  factor: number,
): AutoMovieVector3Tuple {
  return [p[0] * factor, p[1] * factor, p[2] * factor];
}
