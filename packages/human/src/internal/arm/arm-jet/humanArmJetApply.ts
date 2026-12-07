import type { AutoMovieScalarJet2 } from "@automovie/interface";

/** A smooth function of a jet, given the function's value and its first two derivatives at the jet's value: `[f, f1 a', f2 a'^2 + f1 a'']`. */
export function humanArmJetApply(
  a: AutoMovieScalarJet2,
  f: number,
  f1: number,
  f2: number,
): AutoMovieScalarJet2 {
  return [f, f1 * a[1], f2 * a[1] * a[1] + f1 * a[2]];
}
