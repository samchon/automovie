import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { hypotBinary64 } from "../../binary64/binary64Operations/hypotBinary64";
import { powerOfTwo } from "../../binary64/binary64Operations/powerOfTwo";

const SUBNORMAL_GUARD: number = powerOfTwo(-511);
const OVERFLOW_GUARD: number = powerOfTwo(511);
const DOWN: number = powerOfTwo(-600);
const SUBNORMAL_UP: number = powerOfTwo(600);

/**
 * Return the unit vector along a three-component array-like vector, or `null`
 * when the vector is zero. Scale before taking a potentially overflowing norm.
 */
export function unit(a: ArrayLike<number>): AutoMovieVector3Tuple | null {
  const x: number = a[0]!;
  const y: number = a[1]!;
  const z: number = a[2]!;
  const maxAbs: number = Math.max(Math.abs(x), Math.abs(y), Math.abs(z));
  if (maxAbs === 0) return null;
  const scale: number =
    maxAbs < SUBNORMAL_GUARD ? SUBNORMAL_UP : maxAbs > OVERFLOW_GUARD ? DOWN : 1;
  const sx: number = x * scale, sy: number = y * scale, sz: number = z * scale;
  const length: number = hypotBinary64(sx, sy, sz);
  return [sx / length, sy / length, sz / length];
}
