import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A local point on the seat in its measured opening frame.
 */
export function at(
  frame: IAutoMovieRigidTransform,
  point: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieCoreVector3.add(
    frame.position,
    AutoMovieCoreQuaternion.rotateVector(frame.rotation, point),
  );
}
