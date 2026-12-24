import type {
  IAutoMovieJointPose,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/** The angles of joints as a posture states them, zero for an axis that a joint leaves out. */
export function jointAngles(
  joints: readonly IAutoMovieJointPose[],
): IAutoMovieMotionHumanPosture["joints"] {
  const angles: IAutoMovieMotionHumanPosture["joints"] = {};
  for (const { bone, flexion, abduction, twist } of joints)
    angles[bone] =
    [flexion ?? 0, abduction ?? 0, twist ?? 0];
  return angles;
}
