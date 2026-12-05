import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { readRotatedVector } from "../readRotatedVector";

/**
 * Rotate a vector into a caller-owned record.
 *
 * The unit quaternion applies the active right-handed rotation `q (v, 0) q⁻¹`.
 * For a source-to-destination rotation, supply `v` in the source frame.
 * The result is in the destination frame, in the same units as `v`.
 * For example, a positive quarter turn about +Z takes +X to +Y.
 *
 * Normalize `q` before calling if its unit length is unknown. The direct
 * path allocates no objects. Overflow recovery may use temporary vectors.
 * Both paths share {@link rotateVector}'s arithmetic and IEEE 754 behavior.
 *
 * The output ownership follows ozz-animation's MIT-licensed
 * {@link https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d99f606eda849acb0b1204f7a3dc20bca1/include/ozz/animation/runtime/local_to_model_job.h#L115 | LocalToModelJob.output}.
 *
 * @param q The unit quaternion mapping the source frame to the destination.
 * @param v The vector in the source frame.
 * @param out A writable record owned by this caller. It may be `v` itself.
 *   The function reads the inputs before overwriting only `out.x`, `out.y`
 *   and `out.z`. Keep it separate from `q` and any value you need to retain.
 * @returns The same `out` record, with each component `Object.is`-equal to
 *   {@link rotateVector} on the original inputs, including after recovery.
 */
export function rotateVectorInto(
  q: IAutoMovieQuaternion,
  v: IAutoMovieVector3,
  out: IAutoMovieVector3,
): IAutoMovieVector3 {
  return readRotatedVector(q, v, writeRotated, out);
}

/**
 * Write a completed rotation into the caller's record.
 */
function writeRotated(
  x: number,
  y: number,
  z: number,
  out: IAutoMovieVector3,
): IAutoMovieVector3 {
  out.x = x;
  out.y = y;
  out.z = z;
  return out;
}
