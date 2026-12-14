import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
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
        : AutoMovieCoreVector3.subtract(
            position,
            AutoMovieCoreQuaternion.rotateVector(rotation, sphere.centre),
          ),
    rotation,
  });
}
