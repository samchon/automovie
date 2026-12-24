import type { ISurfaceGapBody } from "./ISurfaceGapBody";
import type { ISurfaceGapWorkspace } from "./ISurfaceGapWorkspace";
import { relatePlaced } from "./relatePlaced";
import { sinkSurfaceFloors } from "./sinkSurfaceFloors";
import { walkSurfaces } from "./walkSurfaces";

/**
 * Find the nearest parts of two surfaces at the places in `work.placed`.
 *
 * @param within Look no further than this, metres, above 0.
 * @returns Their distance, 0 or less where they cut each other, or `Infinity` where nothing is
 *   nearer than `within`. `work.best` holds the pair.
 */
export function findNearestSurfaces(
  a: ISurfaceGapBody,
  b: ISurfaceGapBody,
  within: number,
  work: ISurfaceGapWorkspace,
): number {
  relatePlaced(work.placed, work.relative);
  sinkSurfaceFloors(a, b, work);
  work.mode = "nearest";
  work.limit = within;
  work.best.distance = Infinity;
  walkSurfaces(a, b, work, 0, 0);
  return work.best.distance;
}
