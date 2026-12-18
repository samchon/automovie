import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { inverse, multiply } from "../rotation/quaternion";
import { readRotationVectorExponential } from "../rotation/readRotationVectorExponential";
import { rotationVectorLog } from "../rotation/rotationVectorLog";
import { length, scale } from "../vectors/vector3";

export function saturatePhysicalStanceBalance(
  actual: IAutoMovieQuaternion,
  intended: IAutoMovieQuaternion,
  limit: number,
): IAutoMovieQuaternion {
  const turn: IAutoMovieVector3 = rotationVectorLog(
    multiply(intended, inverse(actual)),
  );
  const angle: number = length(turn);
  if (angle <= limit || angle === 0) return intended;
  return multiply(
    readRotationVectorExponential(scale(turn, limit / angle), limit),
    actual,
  );
}
