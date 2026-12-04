import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_BONES_SHOULDERS } from "../../internal/body-kinematics/HUMAN_BONES_SHOULDERS";
import { prepareResolveHumanTrunk } from "../trunk-pose/prepareResolveHumanTrunk";

/*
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
    return AutoMovieEngineVector3.prepareLerp(
      bones[AutoMovieEngineBoneIndex.leftUpperArm]!.worldPosition,
      bones[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition,
    )(0.5);
  };
}
