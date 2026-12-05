import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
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
  const place: number = AutoMovieEngineBoneIndex[bone];
  const demand: IAutoMovieSkeletonPoseResolution.IBoneDemand =
    body.poseResolution.prepareBones([bone]);
  return (
    bones: IAutoMovieSkeletonPoseResolution.IReading,
  ): IAutoMovieRigidTransform =>
    AutoMovieEngineRigidTransform.bone(demand.read(bones)[place]!);
}
