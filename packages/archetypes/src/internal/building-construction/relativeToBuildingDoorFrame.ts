import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieQuaternion,
  IAutoMovieTransform,
} from "@automovie/interface";

/**
 * Re-express a door-local transform in the leaf frame.
 */
export function relativeToBuildingDoorFrame(
  transform: IAutoMovieTransform,
  frame: IAutoMovieTransform,
): IAutoMovieTransform {
  const inverse: IAutoMovieQuaternion = AutoMovieCoreQuaternion.inverse(
    frame.rotation,
  );
  return {
    ...transform,
    translation: AutoMovieCoreQuaternion.rotateVector(
      inverse,
      AutoMovieCoreVector3.subtract(transform.translation, frame.translation),
    ),
    rotation: AutoMovieCoreQuaternion.multiply(inverse, transform.rotation),
  };
}
