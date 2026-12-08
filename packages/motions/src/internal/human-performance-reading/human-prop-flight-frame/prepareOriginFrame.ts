import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionPropLaunch,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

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
