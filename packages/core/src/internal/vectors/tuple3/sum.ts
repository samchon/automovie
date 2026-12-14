import type { AutoMovieVector3Tuple } from "@automovie/interface";

export function sum(
  ...vectors: readonly Readonly<AutoMovieVector3Tuple>[]
): AutoMovieVector3Tuple {
  const out: AutoMovieVector3Tuple = [0, 0, 0];
  for (const v of vectors) {
    out[0] += v[0];
    out[1] += v[1];
    out[2] += v[2];
  }
  return out;
}
