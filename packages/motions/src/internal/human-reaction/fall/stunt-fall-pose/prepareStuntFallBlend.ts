import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { prepareHumanShapeBlend } from "../../../pose-shape-blend/prepareHumanShapeBlend";
import { prepareStuntFallLiveBlend } from "./prepareStuntFallLiveBlend";

/**
 * Prepare to blend one posture toward another by a weight.
 *
 * Joints, root, yaw by the shortest arc, pitch and roll blend. The limbs are
 * the target's, an explicit rotation is left to the blended attitude, and the
 * fingers switch halfway.
 *
 * @param from The posture at weight 0.
 * @param to The posture at weight 1.
 * @param jointsAt The joints blend by the weight, prepared by the caller
 *   whose joint maps are fixed; the blend of the postures own joints when
 *   absent, which is then prepared here and no sooner.
 * @returns The reader of the blend by the weight.
 */
export function prepareStuntFallBlend(
  from: IAutoMovieMotionHumanPosture,
  to: IAutoMovieMotionHumanPosture,
  jointsAt: (weight: number) => IAutoMovieMotionHumanPosture["joints"] =
    prepareHumanShapeBlend(from.joints, to.joints),
): (weight: number) => IAutoMovieMotionHumanPosture {
  const blend: ReturnType<typeof prepareStuntFallLiveBlend<undefined>> =
    prepareStuntFallLiveBlend<undefined>(from, to, { jointsAt });
  return (weight: number): IAutoMovieMotionHumanPosture =>
    blend(weight, undefined);
}
