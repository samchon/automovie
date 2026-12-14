import type { IAutoMovieResolvedJointAngles } from "@automovie/interface";

export function clinicalDeviation(
  joint: IAutoMovieResolvedJointAngles,
): number {
  return (
    joint.flexion * joint.flexion +
    joint.abduction * joint.abduction +
    joint.twist * joint.twist
  );
}
