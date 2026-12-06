import type {
  IAutoMovieBone,
  IAutoMovieJointPose,
  IAutoMovieJointRotationFrame,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import { prepareClampJointToSkeletonResolved } from "./prepareClampJointToSkeletonResolved";
import { swingTwistRangeOf } from "../kinematics/swing-twist/swingTwistRangeOf";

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
