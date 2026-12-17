import type { AutoMovieScalarJet2 } from "@automovie/interface";

import { humanJetApply } from "./humanJetApply";

/** Sine. */
export function humanJetSin(a: AutoMovieScalarJet2): AutoMovieScalarJet2 {
  return humanJetApply(a, Math.sin(a[0]), Math.cos(a[0]), -Math.sin(a[0]));
}
