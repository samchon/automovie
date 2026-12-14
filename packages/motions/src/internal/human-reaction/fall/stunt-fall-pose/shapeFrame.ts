import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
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
    centre: AutoMovieCoreVector3.add(
      pose.position,
      AutoMovieCoreQuaternion.rotateVector(
        pose.rotation,
        shape.transform.position,
      ),
    ),
    inverse: AutoMovieCoreQuaternion.inverse(
      AutoMovieCoreQuaternion.multiply(
        pose.rotation,
        shape.transform.rotation,
      ),
    ),
  };
}
