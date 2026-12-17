import type { AutoMovieScalarJet2 } from "@automovie/interface";

import { humanJetApply } from "./humanJetApply";

/** Square root. */
export function humanJetSqrt(a: AutoMovieScalarJet2): AutoMovieScalarJet2 {
  const r: number = Math.sqrt(a[0]);
  return humanJetApply(a, r, 1 / (2 * r), -1 / (4 * r * a[0]));
}
