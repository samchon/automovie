import type { AutoMovieScalarJet2 } from "@automovie/interface";

/** The parameter itself at `x`, scaled by `slope` (its derivative in the caller's parameter). */
export function humanJetSeed(
  x: number,
  slope: number = 1,
): AutoMovieScalarJet2 {
  return [x, slope, 0];
}
