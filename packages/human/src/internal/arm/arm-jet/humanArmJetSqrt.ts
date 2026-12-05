import type { AutoMovieScalarJet2 } from "@automovie/interface";

import { humanArmJetApply } from "./humanArmJetApply";

/** Square root. */
export function humanArmJetSqrt(a: AutoMovieScalarJet2): AutoMovieScalarJet2 {
  const r: number = Math.sqrt(a[0]);
  return humanArmJetApply(a, r, 1 / (2 * r), -1 / (4 * r * a[0]));
}
