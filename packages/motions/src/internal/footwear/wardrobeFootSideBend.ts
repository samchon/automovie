import { AutoMovieCoreMath } from "@automovie/core";

import { wardrobeFootAngleResolution } from "./wardrobeFootAngleResolution";

/**
 * Find the least side bend, degrees within `room`, whose shoulder offset
 * reaches `need`.
 *
 * `offset` reads the working shoulder's outward offset, metres, at a side bend
 * and grows with the bend. A need the unbent offset meets takes no bend, and
 * one the whole room cannot meet takes the room. Preserve the original
 * relative precision and keep the clearing endpoint within 0.001 degrees.
 */
export function wardrobeFootSideBend(
  need: number,
  room: number,
  offset: (bend: number) => number,
): number {
  if (offset(0) >= need) return 0;
  if (room <= 0 || offset(room) < need) return room;
  return AutoMovieCoreMath.bracketedBisection(
    (bend) => offset(bend) < need,
    0,
    room,
    wardrobeFootAngleResolution(room),
  );
}
