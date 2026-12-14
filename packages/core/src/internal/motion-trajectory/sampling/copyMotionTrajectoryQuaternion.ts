import type { IAutoMovieQuaternion } from "@automovie/interface";

/** Copy a quaternion at the public read boundary. */
export function copyMotionTrajectoryQuaternion(
  q: IAutoMovieQuaternion | null,
): IAutoMovieQuaternion | null {
  return q === null ? null : { ...q };
}
