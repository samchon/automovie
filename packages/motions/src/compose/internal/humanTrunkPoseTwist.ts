import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { IHumanTrunkPoseSpinal } from "./IHumanTrunkPoseSpinal";
import { HUMAN_TRUNK_POSE_ZERO } from "./HUMAN_TRUNK_POSE_ZERO";
import { humanTrunkPoseDistribute } from "./humanTrunkPoseDistribute";
import { humanTrunkPoseRoom } from "./humanTrunkPoseRoom";
import type { HumanTrunkPoseSpinalBone } from "./HumanTrunkPoseSpinalBone";
import { HUMAN_TRUNK_POSE_SEGMENT } from "./HUMAN_TRUNK_POSE_SEGMENT";

/*
 * A twist about the vertical shared over the lumbar (`spine`) and thoracic
 * (`chest`) joints by the given weights within each joint's room, and with
 * `righting` taken back by the neck and the head within theirs, half each,
 * so the head keeps facing as it did.
 * Parameter body: The body, for the joints' ranges.
 * Parameter posture: The posture.
 * Parameter yaw: The twist, degrees, positive toward the performer's left.
 * Parameter weights: The lumbar and thoracic weights; the cervical weight is
 * not read.
 * Parameter righting: Whether the neck and the head take the twist back.
 * Returns: The posture with the spinal joints twisted.
 */
export function humanTrunkPoseTwist(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  yaw: number,
  weights: Readonly<IHumanTrunkPoseSpinal>,
  righting: boolean,
): IAutoMovieMotionHumanPosture {
  const joints: IAutoMovieMotionHumanPosture["joints"] = {
    ...posture.joints,
  };
  const bones: readonly HumanTrunkPoseSpinalBone[] = ["spine", "chest"];
  const shares: number[] = humanTrunkPoseDistribute(
    yaw,
    bones.map((bone: HumanTrunkPoseSpinalBone): number => weights[HUMAN_TRUNK_POSE_SEGMENT[bone]]),
    bones.map((bone: HumanTrunkPoseSpinalBone): number =>
      humanTrunkPoseRoom(body, bone, 2, (joints[bone] ?? HUMAN_TRUNK_POSE_ZERO)[2], Math.sign(yaw)),
    ),
  );
  let turned: number = 0;
  bones.forEach((bone: HumanTrunkPoseSpinalBone, i: number): void => {
    const was: readonly [number, number, number] = joints[bone] ?? HUMAN_TRUNK_POSE_ZERO;
    joints[bone] = [was[0], was[1], was[2] + shares[i]!];
    turned += shares[i]!;
  });
  if (righting)
    for (const bone of ["neck", "head"] as const) {
      const was: readonly [number, number, number] = joints[bone] ?? HUMAN_TRUNK_POSE_ZERO;
      const back: number = -turned / 2;
      joints[bone] = [
        was[0],
        was[1],
        was[2] +
          Math.sign(back) *
            Math.min(
              Math.abs(back),
              humanTrunkPoseRoom(body, bone, 2, was[2], Math.sign(back)),
            ),
      ];
    }
  return { ...posture, joints };
}
