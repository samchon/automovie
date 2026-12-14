import type { AutoMovieVector3Tuple } from "@automovie/interface";

export function combine(
  terms: readonly (readonly [number, Readonly<AutoMovieVector3Tuple>])[],
): AutoMovieVector3Tuple {
  const out: AutoMovieVector3Tuple = [0, 0, 0];
  for (const [k, a] of terms) {
    out[0] += k * a[0];
    out[1] += k * a[1];
    out[2] += k * a[2];
  }
  return out;
}
