import { compareMotionKeyFractions } from "../exact-polynomials/motionKeyFraction";
import type { IRegionPlace } from "./IRegionPlace";

/**
 * Exact order of two points along an axis: 1, -1 or 0.
 *
 * Rounding to the nearest number keeps the order, so rounded coordinates that
 * differ decide it.
 */
export function compareRegionPlaces(
  a: IRegionPlace,
  b: IRegionPlace,
  axis: "x" | "y",
): number {
  const p: number = a.near[axis];
  const q: number = b.near[axis];
  return p > q ? 1 : p < q ? -1 : compareMotionKeyFractions(a[axis], b[axis]);
}
