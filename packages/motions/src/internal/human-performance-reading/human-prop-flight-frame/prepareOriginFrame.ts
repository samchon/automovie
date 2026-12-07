import { AutoMovieEngineVector3, AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionPropLaunch, IAutoMovieVector3, IAutoMovieQuaternion, IAutoMovieRigidTransform } from "@automovie/interface";

/**
 * Convert a projectile's centre back to the displayed prop origin.
 */
export function prepareOriginFrame(
  sphere: IAutoMovieMotionPropLaunch["sphere"],
): (
  position: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
) => IAutoMovieRigidTransform {
  return (
    position: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
  ): IAutoMovieRigidTransform => ({
    position:
      sphere === undefined
        ? position
        : AutoMovieEngineVector3.subtract(
            position,
            AutoMovieEngineQuaternion.rotateVector(rotation, sphere.centre),
          ),
    rotation,
  });
}
