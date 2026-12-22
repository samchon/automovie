import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Scale a vector by a number. */
export function constructionPortBandScale(
  a: AutoMovieVector3Tuple,
  k: number,
): AutoMovieVector3Tuple {
  return [a[0] * k, a[1] * k, a[2] * k];
}
