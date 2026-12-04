import type { AutoMovieScalarJet2 } from "@automovie/interface";

export function apply(
  a: AutoMovieScalarJet2,
  f: number,
  f1: number,
  f2: number,
): AutoMovieScalarJet2 {
  return [f, f1 * a[1], f2 * a[1] * a[1] + f1 * a[2]];
}
