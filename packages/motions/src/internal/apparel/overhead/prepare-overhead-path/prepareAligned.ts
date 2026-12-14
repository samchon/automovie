import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Put a loop's local pivot on the world anchor under the chosen rotation.
 */
export function prepareAligned(
  local: IAutoMovieVector3,
): (
  rotation: IAutoMovieQuaternion,
  world: IAutoMovieVector3,
) => IAutoMovieRigidTransform {
  return (
    rotation: IAutoMovieQuaternion,
    world: IAutoMovieVector3,
  ): IAutoMovieRigidTransform => ({
    position: AutoMovieCoreVector3.subtract(
      world,
      AutoMovieCoreQuaternion.rotateVector(rotation, local),
    ),
    rotation,
  });
}
