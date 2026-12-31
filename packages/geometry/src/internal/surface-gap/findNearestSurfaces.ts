import type { ISurfaceGapBody } from "./ISurfaceGapBody";
import type { ISurfaceGapWorkspace } from "./ISurfaceGapWorkspace";
import { relatePlaced } from "./relatePlaced";
import { sinkSurfaceFloors } from "./sinkSurfaceFloors";
import { walkSurfaces } from "./walkSurfaces";

/**
 * Find the nearest parts of two surfaces at the places in `work.placed`.
 *
 * @param within Look no further than this, metres, above 0.
 * @param enough A pair this near answers the question, so the search ends with it. The pair is the
 *   nearest one only where its distance is above this.
 * @returns Their distance, 0 or less where they cut each other, or `Infinity` where nothing is
 *   nearer than `within`. `work.best` holds the pair.
 */
export function findNearestSurfaces(
  a: ISurfaceGapBody,
  b: ISurfaceGapBody,
  within: number,
  work: ISurfaceGapWorkspace,
  enough: number = 0,
): number {
  relatePlaced(work.placed, work.relative, work.translationErrors);
  sinkSurfaceFloors(a, b, work);
  work.mode = "nearest";
  work.limit = within;
  work.exact = undefined;
  work.enough = enough;
  work.best.distance = Infinity;
  walkSurfaces(a, b, work, 0, 0);
  return work.best.distance;
}
