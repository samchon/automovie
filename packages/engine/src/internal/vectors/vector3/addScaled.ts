import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Add `b` scaled by `s` to `a`.
 *
 * Scales `b` before the sums, so the result equals `add(a, scale(b, s))` bit
 * for bit.
 */
export function addScaled(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  s: number,
): IAutoMovieVector3 {
  const offsetX: number = b.x * s;
  const offsetY: number = b.y * s;
  const offsetZ: number = b.z * s;
  return { x: a.x + offsetX, y: a.y + offsetY, z: a.z + offsetZ };
}
