import type { AutoMovieVector3Tuple } from "@automovie/interface";

export function scale(
  a: AutoMovieVector3Tuple,
  s: number,
): AutoMovieVector3Tuple {
  return [a[0] * s, a[1] * s, a[2] * s];
}
