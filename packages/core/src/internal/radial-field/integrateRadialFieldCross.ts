import type { Point } from "./Point";

/*
 * Signed twice-area of two planar vectors.
 */
export function integrateRadialFieldCross(a: Point, b: Point): number {
  return a[0] * b[1] - a[1] * b[0];
}
