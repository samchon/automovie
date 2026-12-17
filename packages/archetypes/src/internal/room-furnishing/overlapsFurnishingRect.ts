import { FURNISHING_RECT_EPSILON } from "./FURNISHING_RECT_EPSILON";
import type { IFurnishingRectRect } from "./IFurnishingRectRect";

/**
 * Whether two rectangles share area; touching within the tolerance is
 * allowed.
 */
export function overlapsFurnishingRect(
  a: IFurnishingRectRect,
  b: IFurnishingRectRect,
): boolean {
  return (
    Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX) > FURNISHING_RECT_EPSILON &&
    Math.min(a.maxZ, b.maxZ) - Math.max(a.minZ, b.minZ) > FURNISHING_RECT_EPSILON
  );
}
