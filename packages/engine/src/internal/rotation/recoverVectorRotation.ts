import { readRotatedVector } from "./readRotatedVector";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";

/*
 * For quaternion components bounded by one, the first cross terms are at
 * most 4 times the largest vector component. The final sum is bounded by
 * 1 + 4 + 8 times that component. Sixteen is the first power of two above it.
 */
const RESCALE: number = 16;

/*
 * Reapply the homogeneous vector formula with enough range for its maximum
 * intermediate. Keep the subnormal remainder displaced by downscaling so an
 * axis unaffected by a large component retains its own small value.
 */
export function recoverVectorRotation(
  q: IAutoMovieQuaternion,
  v: IAutoMovieVector3,
): IAutoMovieVector3 | null {
  // Each admission is written so a NaN fails it: a NaN or infinite component
  // of the quaternion leaves its largest magnitude not at most one, and one of
  // the vector leaves a NaN remainder below. Admitted inputs are finite, and
  // their rescaled direct computation is finite, so the recovery recurses at
  // most once more; a declined input keeps the direct formula's result.
  if (
    !(Math.max(Math.abs(q.x), Math.abs(q.y), Math.abs(q.z), Math.abs(q.w)) <= 1)
  )
    return null;

  const scaled: IAutoMovieVector3 = {
    x: v.x / RESCALE,
    y: v.y / RESCALE,
    z: v.z / RESCALE,
  };
  const lost: IAutoMovieVector3 = {
    x: v.x - scaled.x * RESCALE,
    y: v.y - scaled.y * RESCALE,
    z: v.z - scaled.z * RESCALE,
  };
  const remainder: number = Math.max(
    Math.abs(lost.x),
    Math.abs(lost.y),
    Math.abs(lost.z),
  );

  // Division by a power of two rounds only in the subnormal range. A
  // nonfinite arithmetic remainder (an infinite or NaN component leaves a NaN
  // one) cannot be recovered by scaling.
  if (!(remainder <= (RESCALE / 2) * Number.MIN_VALUE)) return null;

  const wide: IAutoMovieVector3 = readRotatedVector(
    q,
    scaled,
    AutoMovieEngineVector3.create,
    undefined,
  );
  if (remainder === 0)
    return {
      x: wide.x * RESCALE,
      y: wide.y * RESCALE,
      z: wide.z * RESCALE,
    };

  const narrow: IAutoMovieVector3 = readRotatedVector(
    q,
    lost,
    AutoMovieEngineVector3.create,
    undefined,
  );
  return {
    x: wide.x * RESCALE + narrow.x,
    y: wide.y * RESCALE + narrow.y,
    z: wide.z * RESCALE + narrow.z,
  };
}
