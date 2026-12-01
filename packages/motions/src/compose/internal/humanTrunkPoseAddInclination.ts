import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { HUMAN_TRUNK_POSE_ZERO } from "./HUMAN_TRUNK_POSE_ZERO";

/*
 * Add a share of the spine's flexion to one bone, keeping its abduction
 * and twist (incline); a bone the record holds none for starts from zero.
 * Parameter joints: The record, written in place.
 * Parameter bone: The lumbar or thoracic bone.
 * Parameter part: Its share of the spine's flexion, 0 to 1.
 * Parameter spine: The spine's flexion, degrees.
 */
export function humanTrunkPoseAddInclination(
  joints: IAutoMovieMotionHumanPosture["joints"],
  bone: "spine" | "chest",
  part: number,
  spine: number,
): void {
  const was: readonly [number, number, number] = joints[bone] ?? HUMAN_TRUNK_POSE_ZERO;
  joints[bone] = [was[0] + part * spine, was[1], was[2]];
}
