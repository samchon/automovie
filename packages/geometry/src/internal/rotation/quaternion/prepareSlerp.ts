import type { IAutoMovieQuaternion } from "@automovie/interface";

import { acosBinary64, sinBinary64 } from "../../binary64/binary64Operations";
import { QUATERNION_NLERP_DOT_THRESHOLD } from "../QUATERNION_NLERP_DOT_THRESHOLD";
import { readNormalizedQuaternionScalars } from "../readNormalizedQuaternionScalars";
import { create } from "./create";

/**
 * Snapshot two unit rotations for interpolation along their shorter arc.
 *
 * The reader depends on the ratio and the stored endpoints. Later endpoint
 * edits do not affect it. A ratio outside zero through one extrapolates.
 * Near-coincident endpoints use normalized linear interpolation. Each read
 * returns a fresh unit rotation.
 */
export function prepareSlerp(
  a: IAutoMovieQuaternion,
  b: IAutoMovieQuaternion,
): (ratio: number) => IAutoMovieQuaternion {
  const first: IAutoMovieQuaternion = { x: a.x, y: a.y, z: a.z, w: a.w };
  const bx: number = b.x;
  const by: number = b.y;
  const bz: number = b.z;
  const bw: number = b.w;
  const cosine: number =
    first.x * bx + first.y * by + first.z * bz + first.w * bw;
  const sign: number = cosine < 0 ? -1 : 1;
  const x: number = bx * sign;
  const y: number = by * sign;
  const z: number = bz * sign;
  const w: number = bw * sign;
  const shortestCosine: number = cosine * sign;
  if (shortestCosine > QUATERNION_NLERP_DOT_THRESHOLD) {
    // The chord, normalized where the shorter arc is nearly parallel.
    const dx: number = x - first.x;
    const dy: number = y - first.y;
    const dz: number = z - first.z;
    const dw: number = w - first.w;
    return (ratio: number): IAutoMovieQuaternion =>
      readNormalizedQuaternionScalars(
        first.x + dx * ratio,
        first.y + dy * ratio,
        first.z + dz * ratio,
        first.w + dw * ratio,
        create,
        undefined,
      );
  }
  const theta: number = acosBinary64(shortestCosine);
  const sine: number = sinBinary64(theta);
  return (ratio: number): IAutoMovieQuaternion => {
    const wa: number = sinBinary64((1 - ratio) * theta) / sine;
    const wb: number = sinBinary64(ratio * theta) / sine;
    // acos loses relative accuracy as cos approaches the switch threshold, so
    // the weights alone leave a norm error near 1e-13; normalize like nlerp.
    return readNormalizedQuaternionScalars(
      first.x * wa + x * wb,
      first.y * wa + y * wb,
      first.z * wa + z * wb,
      first.w * wa + w * wb,
      create,
      undefined,
    );
  };
}
