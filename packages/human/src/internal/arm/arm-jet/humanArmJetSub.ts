import type { AutoMovieScalarJet2 } from "@automovie/interface";

/** Difference. */
export function humanArmJetSub(
  a: AutoMovieScalarJet2,
  b: AutoMovieScalarJet2,
): AutoMovieScalarJet2 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}
