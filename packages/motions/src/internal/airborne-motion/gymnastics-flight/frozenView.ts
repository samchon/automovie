import type { IAutoMovieMotionHumanPosture, IAutoMoviePose, IAutoMovieJointPose } from "@automovie/interface";

/**
 * Copy actual canonical clinical values under the original limb-only freeze
 * policy.
 */
export function frozenView(
  posture: IAutoMovieMotionHumanPosture,
  pose: IAutoMoviePose,
): IAutoMovieMotionHumanPosture {
  const joints: IAutoMovieMotionHumanPosture["joints"] = {};
  for (const joint of pose.joints as readonly IAutoMovieJointPose[])
    // A joint the pose leaves unset stands at clinical zero, as the
    // resolver itself reads it.
    joints[joint.bone] = [
      joint.flexion ?? 0,
      joint.abduction ?? 0,
      joint.twist ?? 0,
    ];
  return { ...posture, joints, limbs: {} };
}
