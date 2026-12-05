import type { IAutoMovieJointPose } from "@automovie/interface";

/**
 * A joint's clinical triple as a pose records it.
 */
export function triple(
  j: IAutoMovieJointPose | undefined,
): readonly [number, number, number] {
  return [j?.flexion ?? 0, j?.abduction ?? 0, j?.twist ?? 0];
}
