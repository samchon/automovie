import type { ISurfaceGapBody } from "./ISurfaceGapBody";
import type { ISurfaceGapWorkspace } from "./ISurfaceGapWorkspace";

/**
 * Let the walls of a ground end below whatever is asked against it, so that their end, which the
 * ground does not have, is never the nearest place.
 */
export function sinkSurfaceFloors(
  a: ISurfaceGapBody,
  b: ISurfaceGapBody,
  { floors, relative: m }: ISurfaceGapWorkspace,
): void {
  if (a.floor !== null)
    floors[0] =
      Math.min(a.floor, m[3]! * b.centre[0]! + m[4]! * b.centre[1]! + m[5]! * b.centre[2]! + m[10]! - 3 * b.reach);
  if (b.floor !== null)
    floors[1] = Math.min(b.floor,
      m[1]! * (a.centre[0]! - m[9]!) + m[4]! * (a.centre[1]! - m[10]!) + m[7]! * (a.centre[2]! - m[11]!) - 3 * a.reach);
}
