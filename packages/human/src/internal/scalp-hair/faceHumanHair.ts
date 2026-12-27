import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Unit way out of the head at a place, which goes on below its middle out of its axis.
 *
 * @param x Place ahead of the middle of the head, metres.
 * @param y Place above it.
 * @param z Place to its right.
 */
export function faceHumanHair(
  x: number,
  y: number,
  z: number,
): AutoMovieVector3Tuple {
  const up: number = Math.max(0, y);
  const norm: number = Math.sqrt(x * x + up * up + z * z);
  return norm < 1e-4 ? [0, 1, 0] : [x / norm, up / norm, z / norm];
}
