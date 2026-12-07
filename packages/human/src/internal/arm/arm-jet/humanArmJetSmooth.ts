import type { AutoMovieScalarJet2 } from "@automovie/interface";

import { humanArmJetApply } from "./humanArmJetApply";
import { humanArmJetC } from "./humanArmJetC";

/** Smoothstep `t^2 (3 - 2t)` of a jet clamped to [0, 1] (constant outside). */
export function humanArmJetSmooth(a: AutoMovieScalarJet2): AutoMovieScalarJet2 {
  const t: number = a[0];
  if (t <= 0) return humanArmJetC(0);
  if (t >= 1) return humanArmJetC(1);
  return humanArmJetApply(
    a,
    t * t * (3 - 2 * t),
    6 * t - 6 * t * t,
    6 - 12 * t,
  );
}
