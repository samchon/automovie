import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointRotationFrame,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import { skeletonJointAxes } from "../joint-axes/skeletonJointAxes";
import { swingTwistRangeFromAxes } from "./swingTwistRangeFromAxes";

/** The frame of a bone of a skeleton for its own limit of swing and twist. */
export function swingTwistRangeOf(
  bone: AutoMovieHumanoidBone,
  skeleton: IAutoMovieSkeleton,
): IAutoMovieJointRotationFrame | undefined {
  return swingTwistRangeFromAxes(
    skeletonJointAxes(skeleton)[bone],
    skeleton.bones.find((record): boolean => record.bone === bone)?.constraint ?? null,
  );
}