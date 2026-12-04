import type { AutoMovieScalarJet2 } from "@automovie/interface";

export function scale(
  a: AutoMovieScalarJet2,
  k: number,
): AutoMovieScalarJet2 {
  return [a[0] * k, a[1] * k, a[2] * k];
}
