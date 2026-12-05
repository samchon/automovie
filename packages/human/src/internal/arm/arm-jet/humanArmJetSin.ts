import type { AutoMovieScalarJet2 } from "@automovie/interface";

import { humanArmJetApply } from "./humanArmJetApply";

/** Sine. */
export function humanArmJetSin(a: AutoMovieScalarJet2): AutoMovieScalarJet2 {
  return humanArmJetApply(a, Math.sin(a[0]), Math.cos(a[0]), -Math.sin(a[0]));
}
