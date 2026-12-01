import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { IHumanTrunkPoseSpinal } from "./IHumanTrunkPoseSpinal";
import { HUMAN_TRUNK_POSE_ZERO } from "./HUMAN_TRUNK_POSE_ZERO";
import { humanTrunkPoseDistribute } from "./humanTrunkPoseDistribute";
import { humanTrunkPoseRoom } from "./humanTrunkPoseRoom";
import type { HumanTrunkPoseSpinalBone } from "./HumanTrunkPoseSpinalBone";
import { HUMAN_TRUNK_POSE_SPINAL } from "./HUMAN_TRUNK_POSE_SPINAL";
import { HUMAN_TRUNK_POSE_SEGMENT } from "./HUMAN_TRUNK_POSE_SEGMENT";

/*
 * A lean shared over the spinal joints: a forward flexion and a side bend,
 * each shared over the lumbar (`spine`), thoracic (`chest`) and cervical
 * (`neck`) joints by the given weights within each joint's room, the pelvis
 * and every other joint unchanged.
 * Parameter body: The body, for the joints' ranges.
 * Parameter posture: The posture.
 * Parameter flexion: Forward flexion, degrees; negative extends.
 * Parameter side: Side bend, degrees, positive toward the performer's left.
 * Parameter weights: The lumbar, thoracic and cervical weights.
 * Returns: The posture with the spinal joints bent.
 */
export function humanTrunkPoseBend(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  flexion: number,
  side: number,
  weights: Readonly<IHumanTrunkPoseSpinal>,
): IAutoMovieMotionHumanPosture {
  const joints: IAutoMovieMotionHumanPosture["joints"] = {
    ...posture.joints,
  };
  // The side bend is about each joint's +Z, negative to the performer's
  // left (`AutoMovieEngineHumanoidJointAxes`), so a bend to the left is a
  // negative abduction.
  for (const [axis, angle] of [
    [0, flexion],
    [1, -side],
  ] as const) {
    if (angle === 0) continue;
    const shares: number[] = humanTrunkPoseDistribute(
      angle,
      HUMAN_TRUNK_POSE_SPINAL.map((bone: HumanTrunkPoseSpinalBone): number => weights[HUMAN_TRUNK_POSE_SEGMENT[bone]]),
      HUMAN_TRUNK_POSE_SPINAL.map((bone: HumanTrunkPoseSpinalBone): number =>
        humanTrunkPoseRoom(
          body,
          bone,
          axis,
          (joints[bone] ?? HUMAN_TRUNK_POSE_ZERO)[axis],
          Math.sign(angle),
        ),
      ),
    );
    HUMAN_TRUNK_POSE_SPINAL.forEach((bone: HumanTrunkPoseSpinalBone, i: number): void => {
      const was: readonly [number, number, number] = joints[bone] ?? HUMAN_TRUNK_POSE_ZERO;
      const next: [number, number, number] = [was[0], was[1], was[2]];
      next[axis] += shares[i]!;
      joints[bone] = next;
    });
  }
  return { ...posture, joints };
}
