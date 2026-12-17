import type { AutoMovieScalarJet2 } from "@automovie/interface";

import { humanJetC } from "./humanJetC";

/** A jet clamped to [0, 1] (constant outside). */
export function humanJetClamp(a: AutoMovieScalarJet2): AutoMovieScalarJet2 {
  return a[0] <= 0 ? humanJetC(0) : a[0] >= 1 ? humanJetC(1) : a;
}
