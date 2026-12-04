import type { IRect } from "./IRect";
import { EPSILON } from "./EPSILON";

/**
 * Whether the whole box lies inside the recipient bounds.
 */
export function within(box: IRect, room: IRect): boolean {
  return (
    box.minX >= room.minX - EPSILON &&
    box.maxX <= room.maxX + EPSILON &&
    box.minZ >= room.minZ - EPSILON &&
    box.maxZ <= room.maxZ + EPSILON
  );
}
