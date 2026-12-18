import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHandFingerPosture,
  IAutoMovieHumanHandFrame,
} from "@automovie/interface";

import { HUMAN_ARM_PRIOR_PRIOR } from "../../arm/arm-prior/HUMAN_ARM_PRIOR_PRIOR";
import { humanHandJointsToward } from "./humanHandJointsToward";

/**
 * A finger's proximal phalanx: turned from the hand's axis across the hand
 * by the posture's spread, then toward the palm by its flexion.
 */
export function humanHandJointsProximal(
  index: number,
  frame: IAutoMovieHumanHandFrame,
): AutoMovieVector3Tuple {
  const posture: IAutoMovieHumanHandFingerPosture =
    HUMAN_ARM_PRIOR_PRIOR.hand.posture;
  return humanHandJointsToward(
    frame,
    posture.spread[index - 1]!,
    posture.proximal[index - 1]!,
  );
}
