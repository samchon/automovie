import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { IHumanTrunkPoseCrouchFit } from "./IHumanTrunkPoseCrouchFit";
import { humanTrunkPosePlanted } from "./humanTrunkPosePlanted";
import { humanTrunkPoseSunk } from "./humanTrunkPoseSunk";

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
  return humanTrunkPoseCrouched(fit, posture, share, fit.back * share * weight);
}

/*
 * The legs are planted before the hips sink, so `humanTrunkPoseSunk` reads the
 * thighs the pelvis's share is limited by, and the knees bend as the root goes
 * down.
 */
export function humanTrunkPoseCrouched(
  fit: IHumanTrunkPoseCrouchFit,
  posture: IAutoMovieMotionHumanPosture,
  share: number,
  back: number,
): IAutoMovieMotionHumanPosture {
  return humanTrunkPosePlanted(
    fit.body,
    humanTrunkPoseSunk(
      fit.body,
      humanTrunkPosePlanted(fit.body, posture, fit.feet, fit.legs),
      fit.depth * share,
      fit.pitch * share,
      back + fit.displacement * share,
    ),
    fit.feet,
    fit.legs,
  );
}
