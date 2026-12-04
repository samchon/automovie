import type { AutoMovieVector3Tuple } from "@automovie/interface";

/*
 * Sum of vectors.
 */
export function add(...vs: AutoMovieVector3Tuple[]): AutoMovieVector3Tuple {
  const out: AutoMovieVector3Tuple = [0, 0, 0];
  for (const v of vs) for (let k: number = 0; k < 3; k++) out[k] += v[k]!;
  return out;
}
