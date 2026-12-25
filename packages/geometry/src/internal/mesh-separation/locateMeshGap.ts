import type { IMeshGapBest } from "./IMeshGapBest";
import type { IMeshGapSurface } from "./IMeshGapSurface";
import { locateMeshGapPair } from "./locateMeshGapPair";
import { visitMeshGap } from "./visitMeshGap";

/**
 * Find the nearest places of two prepared triangle surfaces in one metre frame.
 *
 * The distance is that of `measureMeshGap`, and so is what it says of surfaces
 * that cross. Several pairs of places may lie equally near; the walk's first is
 * returned.
 *
 * @returns The distance, and the place on each surface as x, y and z.
 */
export function locateMeshGap(
  first: IMeshGapSurface,
  second: IMeshGapSurface,
): { distance: number; first: number[]; second: number[] } {
  const best: IMeshGapBest = { distance2: Infinity };
  const scratch: Float64Array = new Float64Array(3);
  visitMeshGap(first.root, second.root, best, scratch);
  const places = locateMeshGapPair(best.first!, best.second!, scratch);
  return { distance: Math.sqrt(best.distance2), ...places };
}
