import type { IAutoMovieJointPose } from "@automovie/interface";

/**
 * A joint record's clinical angles, an unset angle as zero.
 */
export function angles(joint: IAutoMovieJointPose): readonly [number, number, number] {
  return [joint.flexion ?? 0, joint.abduction ?? 0, joint.twist ?? 0];
}
