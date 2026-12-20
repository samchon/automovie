import {
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryQuaternion as Q,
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
