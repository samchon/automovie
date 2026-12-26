import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Direction that hair at a place takes its light from.
 *
 * It points out of the head, below the eyes level from its axis, and bends
 * toward the open side of the lock.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the bend by the slope of the
 *   density
 *
 * @param x Place forward of the middle of the head, metres.
 * @param y Place above it.
 * @param z Place to its right.
 * @param slopeX Slope of the hair's density toward its open side, forward.
 * @param slopeZ The same to the right.
 * @returns A unit vector.
 */
export function bendHumanHairNormal(
  x: number, y: number, z: number, slopeX: number, slopeZ: number,
): AutoMovieVector3Tuple {
  const up: number = Math.max(0, y);
  let norm: number = Math.sqrt(x * x + up * up + z * z) || 1;
  const nx: number = x / norm;
  const ny: number = up / norm;
  const nz: number = z / norm;
  const wx: number = nx + BEND * slopeX;
  const wz: number = nz + BEND * slopeZ;
  norm = Math.sqrt(wx * wx + ny * ny + wz * wz) || 1;
  const bx: number = 0.44 * nx + 0.56 * wx / norm;
  const by: number = 0.44 * ny + 0.56 * ny / norm;
  const bz: number = 0.44 * nz + 0.56 * wz / norm;
  norm = Math.sqrt(bx * bx + by * by + bz * bz) || 1;
  return [bx / norm, by / norm, bz / norm];
}

/** Bend of the normal by the density's slope, 2.2 of the source by 330 / 255. */
const BEND: number = 2.2 * 330 / 255;
