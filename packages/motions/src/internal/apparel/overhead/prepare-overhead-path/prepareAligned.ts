import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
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
    position: AutoMovieEngineVector3.subtract(
      world,
      AutoMovieEngineQuaternion.rotateVector(rotation, local),
    ),
    rotation,
  });
}
