import { AutoMovieEngineRigidTransform } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieRigidTransform,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

/*
 * One bone's frame in a placed body.
 */
export function frameHumanBone(
  bones: IAutoMovieSkeletonPoseResolution.IReading,
  bone: AutoMovieHumanoidBone,
): IAutoMovieRigidTransform {
  return AutoMovieEngineRigidTransform.bone(bones.bone(bones.index(bone)));
}
