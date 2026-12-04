import type { AutoMovieVector3Tuple } from "@automovie/interface";

/*
 * Vector times a scalar.
 */
export function scale(v: AutoMovieVector3Tuple, k: number): AutoMovieVector3Tuple {
  return [v[0] * k, v[1] * k, v[2] * k];
}
