import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** Write a frame in the axes of another one, when both are known in the same axes. */
export function relativeTo(
  within: IAutoMovieRigidTransform,
  frame: IAutoMovieRigidTransform,
): IAutoMovieRigidTransform {
  const back: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.inverse(
    within.rotation,
  );
  return {
    position: AutoMovieGeometryQuaternion.rotateVector(
      back,
      AutoMovieGeometryVector3.subtract(frame.position, within.position),
    ),
    rotation: AutoMovieGeometryQuaternion.normalize(
      AutoMovieGeometryQuaternion.multiply(back, frame.rotation),
    ),
  };
}
