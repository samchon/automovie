import { WARDROBE_FOOT_BISECTIONS } from "./WARDROBE_FOOT_BISECTIONS";

/**
 * Find the least side bend, degrees within `room`, whose shoulder offset
 * reaches `need`.
 *
 * `offset` reads the working shoulder's outward offset, metres, at a side bend
 * and grows with the bend. A need the unbent offset meets takes no bend, and
 * one the whole room cannot meet takes the room. Reads `offset` at most
 * `WARDROBE_FOOT_BISECTIONS + 2` times.
 */
export function wardrobeFootSideBend(
  need: number,
  room: number,
  offset: (bend: number) => number,
): number {
  if (offset(0) >= need) return 0;
  if (offset(room) < need) return room;
  let low: number = 0;
  let high: number = room;
  for (let k: number = 0; k < WARDROBE_FOOT_BISECTIONS; ++k) {
    const middle: number = (low + high) / 2;
    if (offset(middle) >= need) high = middle;
    else low = middle;
  }
  return high;
}
