import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { length } from "../vectors/vector3/length";
import { readRotationVectorExponential } from "./readRotationVectorExponential";

/** Exponentiate a rotation vector into a quaternion. */
export function rotationVectorExp(
  vector: IAutoMovieVector3,
): IAutoMovieQuaternion {
  return readRotationVectorExponential(vector, length(vector));
}
