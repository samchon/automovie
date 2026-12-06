import type { AutoMovieHumanoidBone, IAutoMovieJointAxes, IAutoMovieJointRotationFrame, IAutoMovieSkeleton } from "@automovie/interface";

import { HUMANOID_JOINT_AXES } from "../joint-axes/HUMANOID_JOINT_AXES";
import { skeletonJointAxes } from "../joint-axes/skeletonJointAxes";
import { swingTwistRangeFromAxes } from "./swingTwistRangeFromAxes";

export function swingTwistRangeOf(
  bone: AutoMovieHumanoidBone,
  skeleton?: IAutoMovieSkeleton,
): IAutoMovieJointRotationFrame | undefined {
  const axes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>> =
    skeleton === undefined
      ? HUMANOID_JOINT_AXES
      : skeletonJointAxes(
          skeleton,
          HUMANOID_JOINT_AXES,
        );
  return swingTwistRangeFromAxes(bone, axes[bone]);
}
