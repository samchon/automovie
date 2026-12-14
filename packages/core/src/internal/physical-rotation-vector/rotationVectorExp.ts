import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readRotationVectorExponential } from "../rotation/readRotationVectorExponential";
import { length } from "../vectors/vector3/length";

/** Exponentiate a rotation vector into a quaternion. */
export function rotationVectorExp(
  vector: IAutoMovieVector3,
): IAutoMovieQuaternion {
  return readRotationVectorExponential(vector, length(vector));
}
