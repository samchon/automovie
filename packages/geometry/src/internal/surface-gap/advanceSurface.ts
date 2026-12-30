import type { ISurfaceGapBody } from "./ISurfaceGapBody";
import type { ISurfaceGapWorkspace } from "./ISurfaceGapWorkspace";
import { relatePlaced } from "./relatePlaced";
import { sinkSurfaceFloors } from "./sinkSurfaceFloors";
import { walkSurfaces } from "./walkSurfaces";

/**
 * Find how far A goes along `work.course` from a place where it is free, until the first pair of parts
 * stands in the way.
 *
 * One walk asks every pair that the way brings together, each by {@link advancePair}. So no part of B is
 * ever passed, and what lies in the other surface stays as it was. Leaves `work.placed` as it was.
 *
 * @param length Metres to go at most, above 0.
 * @param clear Metres that the pairs keep. A pair that is nearer already stops at once what brings it nearer.
 * @param still Metres by which the way may be told too short.
 * @returns The metres to go. Below `length`, `work.best` holds the pair in the way as it stands there.
 */
export function advanceSurface(
  a: ISurfaceGapBody,
  b: ISurfaceGapBody,
  length: number,
  clear: number,
  still: number,
  work: ISurfaceGapWorkspace,
): number {
  relatePlaced(work.placed, work.relative, work.translationErrors);
  sinkSurfaceFloors(a, b, work);
  work.mode = "advance";
  work.clear = clear;
  work.still = still;
  work.ahead = length;
  work.limit = clear + length;
  walkSurfaces(a, b, work, 0, 0);
  return work.ahead;
}
