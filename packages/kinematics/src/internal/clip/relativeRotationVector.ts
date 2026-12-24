import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRotationOperations as Rotation,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** The shorter rotation vector of `to · from⁻¹`, radians. */
export function relativeRotationVector(
  from: IAutoMovieQuaternion,
  to: IAutoMovieQuaternion,
): IAutoMovieVector3 {
  return Rotation.rotationVectorLog(Q.multiply(to, Q.inverse(from)));
}
