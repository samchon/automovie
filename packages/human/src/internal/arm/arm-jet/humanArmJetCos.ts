import type { AutoMovieScalarJet2 } from "@automovie/interface";

import { humanArmJetApply } from "./humanArmJetApply";

/** Cosine. */
export function humanArmJetCos(a: AutoMovieScalarJet2): AutoMovieScalarJet2 {
  return humanArmJetApply(a, Math.cos(a[0]), -Math.sin(a[0]), -Math.cos(a[0]));
}
