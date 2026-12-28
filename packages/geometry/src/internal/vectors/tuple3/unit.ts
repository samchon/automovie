import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { hypotBinary64 } from "../../binary64/binary64Operations/hypotBinary64";
import { powerOfTwo } from "../../binary64/binary64Operations/powerOfTwo";

const SUBNORMAL_GUARD: number = powerOfTwo(-511);
const SUBNORMAL_UP: number = powerOfTwo(600);

/**
 * Return the unit vector along a three-component array-like vector, or `null`
 * when its norm is zero or overflows.
 */
export function unit(a: ArrayLike<number>): AutoMovieVector3Tuple | null {
  const x: number = a[0]!;
  const y: number = a[1]!;
  const z: number = a[2]!;
  const maxAbs: number = Math.max(Math.abs(x), Math.abs(y), Math.abs(z));
  if (maxAbs === 0) return null;
  if (maxAbs < SUBNORMAL_GUARD) {
    const sx: number = x * SUBNORMAL_UP;
    const sy: number = y * SUBNORMAL_UP;
    const sz: number = z * SUBNORMAL_UP;
    const l: number = hypotBinary64(sx, sy, sz);
    return l > 0 && l < Infinity ? [sx / l, sy / l, sz / l] : null;
  }
  const l: number = hypotBinary64(x, y, z);
  // A huge vector's Euclidean norm can overflow binary64.
  return l > 0 && l < Infinity ? [x / l, y / l, z / l] : null;
}
