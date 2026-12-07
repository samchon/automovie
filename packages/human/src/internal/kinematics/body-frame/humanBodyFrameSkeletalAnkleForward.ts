import type { IAutoMovieHumanLegPrior } from "@automovie/interface";

import { HUMAN_LEG_PRIOR_PRIOR } from "../../leg/leg-prior/HUMAN_LEG_PRIOR_PRIOR";

/**
 * Retained nominal ankle-joint AP placement in the same world frame.
 * The old ankle regression is not a measured loop-centroid-to-bone map.
 * Foot local ankle X=0 is translated to this value once; it does not
 * translate the frame's skin priors or force a generated loop centroid.
 */
export function humanBodyFrameSkeletalAnkleForward(
  fat: number,
  muscularity: number,
  scale: number,
): number {
  const prior: IAutoMovieHumanLegPrior.IAnkle =
    HUMAN_LEG_PRIOR_PRIOR.ankle;
  return (
    (prior.offset + prior.fat * fat + prior.muscularity * muscularity) * scale
  );
}
