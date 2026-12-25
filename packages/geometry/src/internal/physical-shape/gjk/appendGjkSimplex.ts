import type { IGjkSimplex } from "./IGjkSimplex";

/** Add a point to a simplex. */
export function appendGjkSimplex(
  simplex: IGjkSimplex,
  x: number,
  y: number,
  z: number,
): void {
  const at: number = 3 * simplex.count;
  simplex.points[at] = x;
  simplex.points[at + 1] = y;
  simplex.points[at + 2] = z;
  ++simplex.count;
}
