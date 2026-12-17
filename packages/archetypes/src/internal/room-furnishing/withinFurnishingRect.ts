import { FURNISHING_RECT_EPSILON } from "./FURNISHING_RECT_EPSILON";
import type { IFurnishingRectRect } from "./IFurnishingRectRect";

/**
 * Whether the whole box lies inside the recipient bounds.
 */
export function withinFurnishingRect(
  box: IFurnishingRectRect,
  room: IFurnishingRectRect,
): boolean {
  return (
    box.minX >= room.minX - FURNISHING_RECT_EPSILON &&
    box.maxX <= room.maxX + FURNISHING_RECT_EPSILON &&
    box.minZ >= room.minZ - FURNISHING_RECT_EPSILON &&
    box.maxZ <= room.maxZ + FURNISHING_RECT_EPSILON
  );
}
