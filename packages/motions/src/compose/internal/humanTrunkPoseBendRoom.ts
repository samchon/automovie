import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { IHumanTrunkPoseSpinal } from "./IHumanTrunkPoseSpinal";
import { HUMAN_TRUNK_POSE_ZERO } from "./HUMAN_TRUNK_POSE_ZERO";
import { humanTrunkPoseRoom } from "./humanTrunkPoseRoom";
import type { HumanTrunkPoseSpinalBone } from "./HumanTrunkPoseSpinalBone";
import { HUMAN_TRUNK_POSE_SPINAL } from "./HUMAN_TRUNK_POSE_SPINAL";
import { HUMAN_TRUNK_POSE_SEGMENT } from "./HUMAN_TRUNK_POSE_SEGMENT";

/*
 * The most a lean may bend the spinal joints on one axis from a posture:
 * the summed room of the weighted joints, degrees.
 * Parameter body: The body.
 * Parameter posture: The posture.
 * Parameter axis: 0 for flexion, 1 for the side bend.
 * Parameter sign: The side: +1 forward or to the left, -1 back or to the
 * right.
 * Parameter weights: The lumbar, thoracic and cervical weights.
 * Returns: Degrees.
 */
export function humanTrunkPoseBendRoom(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  axis: 0 | 1,
  sign: number,
  weights: Readonly<IHumanTrunkPoseSpinal>,
): number {
  // The side bend to the left is a negative abduction.
  const toward: number = axis === 1 ? -sign : sign;
  return HUMAN_TRUNK_POSE_SPINAL.reduce(
    (sum: number, bone: HumanTrunkPoseSpinalBone): number =>
      weights[HUMAN_TRUNK_POSE_SEGMENT[bone]] > 0
        ? sum +
          humanTrunkPoseRoom(body, bone, axis, (posture.joints[bone] ?? HUMAN_TRUNK_POSE_ZERO)[axis], toward)
        : sum,
    0,
  );
}
