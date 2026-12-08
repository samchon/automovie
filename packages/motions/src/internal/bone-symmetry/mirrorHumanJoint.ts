import type { IAutoMovieJointPose } from "@automovie/interface";

import { mirrored as humanArmMirrorMirrored } from "../arm-trajectory/human-arm-mirror/mirrored";

/**
 * One joint record's mirror image, as `pose` mirrors each of a pose's: a
 * side's record renamed to the other side with its clinical angles as they
 * are, a midline record's lateral bend and twist negated.
 * Parameter joint: The record.
 * Returns: Its mirror image, a fresh record.
 */
export function mirrorHumanJoint(
  joint: IAutoMovieJointPose,
): IAutoMovieJointPose {
  return humanArmMirrorMirrored({
    pose: { skeleton: "", root: null, joints: [joint] },
    others: [],
  }).pose.joints[0]!;
}
