import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { IHumanTrunkPoseSpinal } from "./IHumanTrunkPoseSpinal";
import { HUMAN_TRUNK_POSE_ZERO } from "./HUMAN_TRUNK_POSE_ZERO";
import { humanTrunkPoseRoom } from "./humanTrunkPoseRoom";
import type { HumanTrunkPoseSpinalBone } from "./HumanTrunkPoseSpinalBone";
import { HUMAN_TRUNK_POSE_SEGMENT } from "./HUMAN_TRUNK_POSE_SEGMENT";

/*
 * The most a twist may turn the lumbar and thoracic joints from a posture
 * toward one side: their summed room, degrees.
 * Parameter body: The body.
 * Parameter posture: The posture.
 * Parameter sign: +1 toward the performer's left, -1 toward the right.
 * Parameter weights: The lumbar and thoracic weights.
 * Returns: Degrees.
 */
export function humanTrunkPoseTwistRoom(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  sign: number,
  weights: Readonly<IHumanTrunkPoseSpinal>,
): number {
  return (["spine", "chest"] as const).reduce(
    (sum: number, bone: HumanTrunkPoseSpinalBone): number =>
      weights[HUMAN_TRUNK_POSE_SEGMENT[bone]] > 0
        ? sum + humanTrunkPoseRoom(body, bone, 2, (posture.joints[bone] ?? HUMAN_TRUNK_POSE_ZERO)[2], sign)
        : sum,
    0,
  );
}
