import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Return a fresh point formed by adding a scaled direction to a base point.
 *
 * Use compatible frames and offset units. Products are evaluated before the
 * coordinate sums, with the same binary64 behavior as separately scaling the
 * direction and adding it.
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
