import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { IHumanTrunkPoseCrouchFit } from "./IHumanTrunkPoseCrouchFit";
import { humanTrunkPoseCrouchBack } from "./humanTrunkPoseCrouchBack";

/*
 * A posture lowered by a share of a fitted crouch, its balance correction
 * weighed.
 */
export function humanTrunkPoseCrouched(
  fit: IHumanTrunkPoseCrouchFit,
  posture: IAutoMovieMotionHumanPosture,
  share: number,
  weight: number = 0,
): IAutoMovieMotionHumanPosture {
  return humanTrunkPoseCrouchBack(fit, posture, share, fit.back * share * weight);
}
