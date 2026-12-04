import type { IRect } from "./IRect";

/**
 * Translate an occupied XZ rectangle.
 */
export function shift(box: IRect, x: number, z: number): IRect {
  return {
    minX: box.minX + x,
    maxX: box.maxX + x,
    minZ: box.minZ + z,
    maxZ: box.maxZ + z,
  };
}
