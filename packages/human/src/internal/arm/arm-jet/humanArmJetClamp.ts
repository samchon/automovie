import type { AutoMovieScalarJet2 } from "@automovie/interface";

import { humanArmJetC } from "./humanArmJetC";

/** A jet clamped to [0, 1] (constant outside). */
export function humanArmJetClamp(a: AutoMovieScalarJet2): AutoMovieScalarJet2 {
  return a[0] <= 0 ? humanArmJetC(0) : a[0] >= 1 ? humanArmJetC(1) : a;
}
