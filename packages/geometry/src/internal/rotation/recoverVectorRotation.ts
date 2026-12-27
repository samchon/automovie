import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { create } from "../vectors/vector3/create";
import { VECTOR_ROTATION_RESCALE } from "./VECTOR_ROTATION_RESCALE";
import { applyVectorRotation } from "./applyVectorRotation";

/**
 * Reapply the homogeneous vector formula with enough range for its maximum
 * intermediate. Keep the subnormal remainder displaced by downscaling so an
 * axis unaffected by a large component retains its own small value.
 */
export function recoverVectorRotation(
  q: IAutoMovieQuaternion,
  v: IAutoMovieVector3,
): IAutoMovieVector3 | null {
  const bound: number = Math.max(
    Math.abs(q.x),
    Math.abs(q.y),
    Math.abs(q.z),
    Math.abs(q.w),
  );
  const scaled: IAutoMovieVector3 = {
    x: v.x / VECTOR_ROTATION_RESCALE,
    y: v.y / VECTOR_ROTATION_RESCALE,
    z: v.z / VECTOR_ROTATION_RESCALE,
  };
  const lost: IAutoMovieVector3 = {
    x: v.x - scaled.x * VECTOR_ROTATION_RESCALE,
    y: v.y - scaled.y * VECTOR_ROTATION_RESCALE,
    z: v.z - scaled.z * VECTOR_ROTATION_RESCALE,
  };
  const remainder: number = Math.max(
    Math.abs(lost.x),
    Math.abs(lost.y),
    Math.abs(lost.z),
  );

  // With |q_i| <= 1 each doubled cross term is at most 4 max|v_i|.
  // Each result is bounded by (1 + 4 + 8) max|v_i|, safely in range
  // after division by 16. Division by a power of two rounds
  // only in the subnormal range. A component above one, a NaN or an infinity
  // in either input meets neither bound (a non-finite component leaves a NaN
  // remainder), and the declined input keeps the direct formula's result.
  const recovers: boolean =
    bound <= 1 && remainder <= (VECTOR_ROTATION_RESCALE / 2) * Number.MIN_VALUE;
  if (recovers === false) return null;

  const wide: IAutoMovieVector3 = applyVectorRotation(
    q,
    scaled,
    create,
    undefined,
  );
  if (remainder === 0)
    return {
      x: wide.x * VECTOR_ROTATION_RESCALE,
      y: wide.y * VECTOR_ROTATION_RESCALE,
      z: wide.z * VECTOR_ROTATION_RESCALE,
    };

  const narrow: IAutoMovieVector3 = applyVectorRotation(
    q,
    lost,
    create,
    undefined,
  );
  return {
    x: wide.x * VECTOR_ROTATION_RESCALE + narrow.x,
    y: wide.y * VECTOR_ROTATION_RESCALE + narrow.y,
    z: wide.z * VECTOR_ROTATION_RESCALE + narrow.z,
  };
}
