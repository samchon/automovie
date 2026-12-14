import type { IAutoMovieJointPose } from "@automovie/interface";

/**
 * Exact composition key: the same bone and the same three coordinates, with
 * null and signed zero kept apart.
 */
export function sameJointPose(
  a: IAutoMovieJointPose,
  b: IAutoMovieJointPose,
): boolean {
  return (
    a.bone === b.bone &&
    Object.is(a.flexion, b.flexion) &&
    Object.is(a.abduction, b.abduction) &&
    Object.is(a.twist, b.twist)
  );
}
