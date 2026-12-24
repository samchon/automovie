import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_ARM_PRIOR_PRIOR } from "../../arm/arm-prior/HUMAN_ARM_PRIOR_PRIOR";
import type { IHumanHandFingerPosture } from "../IHumanHandFingerPosture";
import type { IHumanHandFrame } from "../IHumanHandFrame";
import { humanHandJointsToward } from "./humanHandJointsToward";

/**
 * A finger's proximal phalanx: turned from the hand's axis across the hand
 * by the posture's spread, then toward the palm by its flexion.
 */
export function humanHandJointsProximal(
  index: number,
  frame: IHumanHandFrame,
): AutoMovieVector3Tuple {
  const posture: IHumanHandFingerPosture =
    HUMAN_ARM_PRIOR_PRIOR.hand.posture;
  return humanHandJointsToward(
    frame,
    posture.spread[index - 1]!,
    posture.proximal[index - 1]!,
  );
}
