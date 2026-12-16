import type { AutoMovieScalarJet2 } from "@automovie/interface";

import { humanJetApply } from "./humanJetApply";
import { humanJetC } from "./humanJetC";

/** Smoothstep `t^2 (3 - 2t)` of a jet clamped to [0, 1] (constant outside). */
export function humanJetSmooth(a: AutoMovieScalarJet2): AutoMovieScalarJet2 {
  const t: number = a[0];
  if (t <= 0) return humanJetC(0);
  if (t >= 1) return humanJetC(1);
  return humanJetApply(
    a,
    t * t * (3 - 2 * t),
    6 * t - 6 * t * t,
    6 - 12 * t,
  );
}
