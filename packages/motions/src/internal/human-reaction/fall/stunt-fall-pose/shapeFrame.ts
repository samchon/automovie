import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IShapeFrame } from "./IShapeFrame";

/**
 * Compose the bone transform with the shape's local transform.
 */
export function shapeFrame(
  pose: IAutoMovieRigidTransform,
  shape: IAutoMoviePhysicalShape,
): IShapeFrame {
  return {
    shape,
    centre: AutoMovieEngineVector3.add(
      pose.position,
      AutoMovieEngineQuaternion.rotateVector(
        pose.rotation,
        shape.transform.position,
      ),
    ),
    inverse: AutoMovieEngineQuaternion.inverse(
      AutoMovieEngineQuaternion.multiply(
        pose.rotation,
        shape.transform.rotation,
      ),
    ),
  };
}
