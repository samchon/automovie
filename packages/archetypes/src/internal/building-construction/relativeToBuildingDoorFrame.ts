import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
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
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    frame.rotation,
  );
  return {
    ...transform,
    translation: AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(transform.translation, frame.translation),
    ),
    rotation: AutoMovieEngineQuaternion.multiply(inverse, transform.rotation),
  };
}
