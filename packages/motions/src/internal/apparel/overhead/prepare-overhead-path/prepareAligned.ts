import { AutoMovieEngineVector3, AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieVector3, IAutoMovieQuaternion, IAutoMovieRigidTransform } from "@automovie/interface";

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
