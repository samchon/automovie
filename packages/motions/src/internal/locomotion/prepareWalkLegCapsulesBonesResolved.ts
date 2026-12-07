import type {
  AutoMovieHumanoidBone,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A posed bone's record.
 */
export function prepareWalkLegCapsulesBonesResolved(
  bone: AutoMovieHumanoidBone,
  position: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
): IAutoMovieResolvedBone {
  return {
    bone,
    localRotation: rotation,
    worldPosition: position,
    worldRotation: rotation,
  };
}
