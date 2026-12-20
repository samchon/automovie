import { AutoMovieGeometryKinematicsOperations } from "@automovie/geometry";
import type {
  IAutoMovieBone,
  IAutoMovieJointPose,
  IAutoMovieJointRotationFrame,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import { prepareClampJointToSkeletonResolved } from "./prepareClampJointToSkeletonResolved";

const swingTwistRangeOf = AutoMovieGeometryKinematicsOperations.swingTwistRangeOf;

export function prepareClampJointToSkeletonOf(
  bone: IAutoMovieJointPose["bone"],
  skeleton: IAutoMovieSkeleton,
): (joint: IAutoMovieJointPose) => IAutoMovieJointPose {
  return prepareClampJointToSkeletonResolved(
    bone,
    skeleton.bones.find((b: IAutoMovieBone): boolean => b.bone === bone),
    (): IAutoMovieJointRotationFrame | undefined =>
      swingTwistRangeOf(bone, skeleton),
  );
}
