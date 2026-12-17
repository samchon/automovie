import type { IAutoMovieJointPose } from "@automovie/interface";

export function sameInputsJoint(
  p: IAutoMovieJointPose,
  q: IAutoMovieJointPose,
): boolean {
  return (
    p.bone === q.bone &&
      Object.is(p.flexion, q.flexion) &&
      Object.is(p.abduction, q.abduction) &&
      Object.is(p.twist, q.twist)
  );
}
