import type { IAutoMovieJointPose } from "@automovie/interface";

/**
 * A joint's clinical triple as a pose records it.
 */
export function triple(
  joint: IAutoMovieJointPose | undefined,
): [number, number, number] {
  return [joint?.flexion ?? 0, joint?.abduction ?? 0, joint?.twist ?? 0];
}
