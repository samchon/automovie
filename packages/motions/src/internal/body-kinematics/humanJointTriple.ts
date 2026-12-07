import type { IAutoMovieJointPose } from "@automovie/interface";

/**
 * A joint's clinical triple as a pose records it, an unset angle or a missing
 * record as zero.
 */
export function humanJointTriple(
  joint: IAutoMovieJointPose | undefined,
): [number, number, number] {
  return [joint?.flexion ?? 0, joint?.abduction ?? 0, joint?.twist ?? 0];
}
