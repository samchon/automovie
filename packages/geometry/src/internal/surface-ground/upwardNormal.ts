import type { IAutoMovieVector3 } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";

/** Normalize an upward vector, or null for a zero or overflowing one. */
export function upwardNormal(
  x: number,
  y: number,
  z: number,
): IAutoMovieVector3 | null {
  const scale: number = Math.max(Math.abs(x), y, Math.abs(z));
  // An infinite component overflows the normalization.
  if (scale === 0 || scale === Infinity) return null;
  const length: number = hypotBinary64(x / scale, y / scale, z / scale);
  return {
    x: x / scale / length || 0,
    y: Math.max(Number.MIN_VALUE, y / scale / length),
    z: z / scale / length || 0,
  };
}
