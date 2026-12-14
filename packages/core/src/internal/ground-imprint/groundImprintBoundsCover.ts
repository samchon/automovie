import type { IGroundImprintBounds } from "./IGroundImprintBounds";

/** Whether a box covers a point, its edges included. */
export function groundImprintBoundsCover(
  { left, right, near, far }: IGroundImprintBounds,
  x: number,
  z: number,
): boolean {
  return left <= x && x <= right && near <= z && z <= far;
}
