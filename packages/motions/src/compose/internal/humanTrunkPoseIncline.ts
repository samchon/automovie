import type { IAutoMovieMotionHumanPosture, IAutoMovieMotionHumanTrunk } from "@automovie/interface";

import { HUMAN_TRUNK_POSE_RHYTHM } from "./HUMAN_TRUNK_POSE_RHYTHM";
import { humanTrunkPosePelvisPitch } from "./humanTrunkPosePelvisPitch";
import { humanTrunkPoseAddInclination } from "./humanTrunkPoseAddInclination";

/*
 * A trunk inclined forward by an angle shared by the lumbopelvic rhythm: the
 * pelvis pitch it takes and the spine and chest flexion added to the given
 * joints. A backward inclination is the pelvis alone, since leaning back is a
 * pelvic tilt.
 * Parameter joints: The posture's joints.
 * Parameter inclination: Forward inclination of the trunk, degrees.
 * Parameter pelvisLimit: The most the pelvis may take, degrees (`pelvisLimit`);
 * the spine takes the rest.
 * Returns: The pelvis pitch, degrees, and the joints with the flexion added.
 */
export function humanTrunkPoseIncline(
  joints: IAutoMovieMotionHumanPosture["joints"],
  inclination: number,
  pelvisLimit: number = Infinity,
): IAutoMovieMotionHumanTrunk.IInclineResult {
  if (inclination <= 0) return { pitch: inclination, joints };
  const pelvis: number = humanTrunkPosePelvisPitch(inclination, pelvisLimit);
  const spine: number = inclination - pelvis;
  const out: IAutoMovieMotionHumanPosture["joints"] = { ...joints };
  const share: number = HUMAN_TRUNK_POSE_RHYTHM.lumbar / (HUMAN_TRUNK_POSE_RHYTHM.lumbar + HUMAN_TRUNK_POSE_RHYTHM.thorax);
  humanTrunkPoseAddInclination(out, "spine", share, spine);
  humanTrunkPoseAddInclination(out, "chest", 1 - share, spine);
  return { pitch: pelvis, joints: out };
}
