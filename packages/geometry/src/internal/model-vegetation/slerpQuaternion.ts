import type { IAutoMovieQuaternion } from "@automovie/interface";

import { acosBinary64, sinBinary64 } from "../binary64/binary64Operations";
import { QUATERNION_NLERP_DOT_THRESHOLD } from "../rotation/QUATERNION_NLERP_DOT_THRESHOLD";
import { create } from "../rotation/quaternion/create";
import { readNormalizedQuaternionScalars } from "../rotation/readNormalizedQuaternionScalars";

/**
 * Interpolate two unit rotations along their shorter arc without allocating a closure.
 *
 * Matches `prepareSlerp(a, b)(ratio)` for one-off evaluations.
 */
export function slerpQuaternion(
  a: IAutoMovieQuaternion,
  b: IAutoMovieQuaternion,
  ratio: number,
): IAutoMovieQuaternion {
  const ax: number = a.x;
  const ay: number = a.y;
  const az: number = a.z;
  const aw: number = a.w;
  const cosine: number = ax * b.x + ay * b.y + az * b.z + aw * b.w;
  const sign: number = cosine < 0 ? -1 : 1;
  const bx: number = b.x * sign;
  const by: number = b.y * sign;
  const bz: number = b.z * sign;
  const bw: number = b.w * sign;
  const shortestCosine: number = cosine * sign;
  if (shortestCosine > QUATERNION_NLERP_DOT_THRESHOLD) {
    return readNormalizedQuaternionScalars(
      ax + (bx - ax) * ratio,
      ay + (by - ay) * ratio,
      az + (bz - az) * ratio,
      aw + (bw - aw) * ratio,
      create,
      undefined,
    );
  }
  const theta: number = acosBinary64(shortestCosine);
  const sine: number = sinBinary64(theta);
  const wa: number = sinBinary64((1 - ratio) * theta) / sine;
  const wb: number = sinBinary64(ratio * theta) / sine;
  return readNormalizedQuaternionScalars(
    ax * wa + bx * wb,
    ay * wa + by * wb,
    az * wa + bz * wb,
    aw * wa + bw * wb,
    create,
    undefined,
  );
}
