import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { applyVectorRotation } from "./applyVectorRotation";
import { recoverVectorRotation } from "./recoverVectorRotation";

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
  return applyVectorRotation(q, v, read, context, recoverVectorRotation);
}
