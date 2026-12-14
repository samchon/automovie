import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A world point in a frame, level with its origin.
 */
export function local(
  frame: IAutoMovieRigidTransform,
  point: IAutoMovieVector3,
): IAutoMovieVector3 {
  const inside: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    AutoMovieCoreQuaternion.inverse(frame.rotation),
    AutoMovieCoreVector3.subtract(point, frame.position),
  );
  return { ...inside, y: 0 };
}
