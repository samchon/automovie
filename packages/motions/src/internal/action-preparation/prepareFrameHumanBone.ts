import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreRigidTransform,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieRigidTransform,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

/**
 * One bone's frame in a placed body.
 */
export function prepareFrameHumanBone(
  body: IAutoMovieMotionHumanBody,
  bone: AutoMovieHumanoidBone,
): (
  bones: IAutoMovieSkeletonPoseResolution.IReading,
) => IAutoMovieRigidTransform {
  const place: number = AutoMovieCoreBoneIndex[bone];
  const demand: IAutoMovieSkeletonPoseResolution.IBoneDemand =
    body.poseResolution.prepareBones([bone]);
  return (
    bones: IAutoMovieSkeletonPoseResolution.IReading,
  ): IAutoMovieRigidTransform =>
    AutoMovieCoreRigidTransform.bone(demand.read(bones)[place]!);
}
