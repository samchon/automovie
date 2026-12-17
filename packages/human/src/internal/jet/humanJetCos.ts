import type { AutoMovieScalarJet2 } from "@automovie/interface";

import { humanJetApply } from "./humanJetApply";

/** Cosine. */
export function humanJetCos(a: AutoMovieScalarJet2): AutoMovieScalarJet2 {
  return humanJetApply(a, Math.cos(a[0]), -Math.sin(a[0]), -Math.cos(a[0]));
}
