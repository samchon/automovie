import type { IRect } from "./IRect";
import { EPSILON } from "./EPSILON";

/**
 * Whether two rectangles share area; touching within the tolerance is
 * allowed.
 */
export function overlaps(a: IRect, b: IRect): boolean {
  return (
    Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX) > EPSILON &&
    Math.min(a.maxZ, b.maxZ) - Math.max(a.minZ, b.minZ) > EPSILON
  );
}
