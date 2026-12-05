import { recoverVectorRotation } from "./recoverVectorRotation";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Read the original quaternion-vector rotation's completed X/Y/Z values. A unit
 * quaternion rotates v in its frame without normalization. When the direct
 * computation overflows, split the vector into an exactly rescalable part and
 * its subnormal remainder. The synchronous visitor owns its result.
 *
 * A NaN or an infinity in either input is no overflow: no rescaling makes it
 * finite, so the recovery declines it and the direct formula's IEEE 754 result
 * stands, as for any other arithmetic on such values.
 */
export function readRotatedVector<Result, Context>(
  q: IAutoMovieQuaternion,
  v: IAutoMovieVector3,
  read: (x: number, y: number, z: number, context: Context) => Result,
  context: Context,
): Result {
  const tx: number = 2 * (q.y * v.z - q.z * v.y);
  const ty: number = 2 * (q.z * v.x - q.x * v.z);
  const tz: number = 2 * (q.x * v.y - q.y * v.x);
  const x: number = v.x + q.w * tx + (q.y * tz - q.z * ty);
  const y: number = v.y + q.w * ty + (q.z * tx - q.x * tz);
  const z: number = v.z + q.w * tz + (q.x * ty - q.y * tx);
  const finiteX: boolean = Math.abs(x) < Infinity;
  const finiteY: boolean = Math.abs(y) < Infinity;
  const finiteZ: boolean = Math.abs(z) < Infinity;
  if (!(finiteX && finiteY && finiteZ)) {
    const recovered: IAutoMovieVector3 | null = recoverVectorRotation(
      q,
      v,
    );
    if (recovered !== null)
      return read(
        finiteX ? x : recovered.x,
        finiteY ? y : recovered.y,
        finiteZ ? z : recovered.z,
        context,
      );
  }
  return read(x, y, z, context);
}

export { recoverVectorRotation } from "./recoverVectorRotation";
