import { weldDistance } from "./weldDistance";

/**
 * Distance within which two places among these points are one, in the unit of
 * their coordinates. A mesh of the points welds two faces that close.
 */
export function placeWeldDistance(
  points: readonly { readonly x: number; readonly y?: number; readonly z: number }[],
): number {
  let reach: number = 0;
  for (const { x, y = 0, z } of points)
    reach = Math.max(reach, Math.abs(x), Math.abs(y), Math.abs(z));
  return weldDistance(reach);
}
