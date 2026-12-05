import { readRotatedVector } from "./readRotatedVector";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";

/**
 * For quaternion components bounded by one, the first cross terms are at
 * most 4 times the largest vector component. The final sum is bounded by
 * 1 + 4 + 8 times that component. Sixteen is the first power of two above it.
 */
const RESCALE: number = 16;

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

  // A unit quaternion's rescaled direct computation stays in range, so the
  // recovery recurses at most once more. Division by a power of two rounds
  // only in the subnormal range. A component above one, a NaN or an infinity
  // in either input meets neither bound (a non-finite component leaves a NaN
  // remainder), and the declined input keeps the direct formula's result.
  const recovers: boolean =
    bound <= 1 && remainder <= (RESCALE / 2) * Number.MIN_VALUE;
  if (recovers === false) return null;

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
