import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { IHumanTrunkPoseCrouchFit } from "./IHumanTrunkPoseCrouchFit";
import { prepareHumanTrunkPosePlanted } from "./humanTrunkPosePlanted";
import { prepareHumanTrunkPoseSunk } from "./humanTrunkPoseSunk";

/*
 * A posture lowered by a share of a fitted crouch, its hips moved back a stated
 * distance. The legs are planted before the hips sink, so `humanTrunkPoseSunk`
 * reads the thighs the pelvis's share is limited by, and the knees bend as the
 * root goes down.
 */
export function prepareHumanTrunkPoseCrouchBack(
  fit: IHumanTrunkPoseCrouchFit,
): (
  posture: IAutoMovieMotionHumanPosture,
  ratio: number,
  back: number,
) => IAutoMovieMotionHumanPosture {
  const planted: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieMotionHumanPosture = prepareHumanTrunkPosePlanted(
    fit.body,
    fit.feet,
    fit.legs,
  );
  const sunk: (
    posture: IAutoMovieMotionHumanPosture,
    depth: number,
    inclination: number,
    back: number,
  ) => IAutoMovieMotionHumanPosture = prepareHumanTrunkPoseSunk(fit.body);
  return (
    posture: IAutoMovieMotionHumanPosture,
    ratio: number,
    back: number,
  ): IAutoMovieMotionHumanPosture =>
    planted(
      sunk(
        planted(posture),
        fit.depth * ratio,
        fit.pitch * ratio,
        back + fit.displacement * ratio,
      ),
    );
}
