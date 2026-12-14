import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_BONES_SHOULDERS } from "../body-kinematics/HUMAN_BONES_SHOULDERS";
import { prepareResolveHumanTrunk } from "../trunk-pose/prepareResolveHumanTrunk";

/**
 * The midpoint of the two shoulder joints on a posture, world metres.
 * Parameter body: The body.
 * Returns: The reader of the point on a posture, as written so far.
 */
export function prepareHumanPlacedShoulders(
  body: IAutoMovieMotionHumanBody,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 {
  const trunk: ReturnType<typeof prepareResolveHumanTrunk> =
    prepareResolveHumanTrunk(body, HUMAN_BONES_SHOULDERS);
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 => {
    const bones: IAutoMovieResolvedBones = trunk(posture);
    return AutoMovieCoreVector3.prepareLerp(
      bones[AutoMovieCoreBoneIndex.leftUpperArm]!.worldPosition,
      bones[AutoMovieCoreBoneIndex.rightUpperArm]!.worldPosition,
    )(0.5);
  };
}
