import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readRotationVectorExponential } from "../../rotation/readRotationVectorExponential";

/**
 * Turn `q` by `exp(v/2)` in its body frame; null or absent blocks stay
 * unchanged.
 */
export function turnMotionTrajectoryQuaternion(
  q: IAutoMovieQuaternion | null,
  v: IAutoMovieVector3 | undefined,
): IAutoMovieQuaternion | null {
  if (q === null || v === undefined) return q;
  const angle: number = Math.hypot(v.x, v.y, v.z);
  if (angle === 0) return q;
  return AutoMovieGeometryQuaternion.multiply(
    q,
    readRotationVectorExponential(v, angle),
  );
}
