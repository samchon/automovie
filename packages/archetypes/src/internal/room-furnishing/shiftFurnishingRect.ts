import type { IFurnishingRectRect } from "./IFurnishingRectRect";

/**
 * Translate an occupied XZ rectangle.
 */
export function shiftFurnishingRect(
  box: IFurnishingRectRect,
  x: number,
  z: number,
): IFurnishingRectRect {
  return {
    minX: box.minX + x,
    maxX: box.maxX + x,
    minZ: box.minZ + z,
    maxZ: box.maxZ + z,
  };
}
