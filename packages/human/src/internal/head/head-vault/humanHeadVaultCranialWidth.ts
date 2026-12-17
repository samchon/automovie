import type { IAutoMovieHumanHeadLandmarks } from "@automovie/interface";

import type { IHumanHeadLayout } from "../head-layout/IHumanHeadLayout";
import { humanHeadMathCrownShare } from "../head-math/humanHeadMathCrownShare";
import { HUMAN_HEAD_PRIOR_PRIOR } from "../head-prior/HUMAN_HEAD_PRIOR_PRIOR";

/** The cranium's half-width share at a height, before the neck. */
export function humanHeadVaultCranialWidth(
  plan: IHumanHeadLayout,
  y: number,
): number {
  const m: IAutoMovieHumanHeadLandmarks = plan.landmarks;
  const g: number = m.glabella[1];
  if (y >= g) return humanHeadMathCrownShare(y, g, plan.vertex - g);
  // Under the eurion's height the vault narrows to the cranial base's
  // width at the tragion.
  const u: number = (g - y) / (g - m.tragion[1]);
  const base: number = plan.tragionFrame === undefined
    ? HUMAN_HEAD_PRIOR_PRIOR.frame.base
    : (2 * plan.tragionFrame.halfBreadth) / plan.breadth;
  const share: number = 1 - (1 - base) * u * u;
  return y >= m.tragion[1] ? share : Math.max(0.5, share);
}
