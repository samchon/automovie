import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanTrunkPosePelvisLimit } from "./humanTrunkPosePelvisLimit";
import { humanTrunkPoseLevel } from "./humanTrunkPoseLevel";

/*
 * The most the pelvis may take of a forward inclination from a posture, as
 * `sunk` reads it: `pelvisLimit` over the planted legs' ankles at the root
 * the pelvis would have level; unbounded when the posture holds no leg goals.
 * Parameter body: The body.
 * Parameter posture: The posture.
 * Returns: Degrees, at least 0, or `Infinity`.
 */
export function humanTrunkPosePelvisRoom(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
): number {
  const left: IAutoMovieVector3 | undefined = posture.limbs.leftLeg?.point;
  const right: IAutoMovieVector3 | undefined = posture.limbs.rightLeg?.point;
  if (left === undefined || right === undefined) return Infinity;
  return humanTrunkPosePelvisLimit(body, humanTrunkPoseLevel(body, posture), posture.yaw, {
    left,
    right,
  });
}
