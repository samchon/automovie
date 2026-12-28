import type { IMeshGapBest } from "./IMeshGapBest";
import type { IMeshGapSurface } from "./IMeshGapSurface";
import { visitMeshGap } from "./visitMeshGap";

/**
 * Measure the least distance between two prepared triangle surfaces in one
 * metre frame.
 *
 * The distance between two triangles that do not cross is attained between an
 * edge of one and an edge of the other, or between a corner of one and the
 * interior of the other, so each triangle pair takes the least of its nine
 * edge-to-edge distances (Ericson 2005, Real-Time Collision Detection, 5.1.9)
 * and its six corner-to-face distances where the corner projects inside the
 * face. Edges cover every corner-to-edge and corner-to-corner case, so a
 * triangle without area still contributes through its edges. Two surfaces that
 * cross get the least distance over their non-crossing features, not 0; the
 * caller decides crossing separately.
 *
 * Each surface is prepared once by `prepareMeshGapSurface` into a box
 * hierarchy over its triangles, so a caller measuring one part against many
 * prepares it once. The two hierarchies are walked together, nearest pair of
 * boxes first, and a pair of boxes no nearer than the running least distance is
 * skipped, which changes no answer; the walk stops at a distance of 0. The
 * surfaces are only read.
 */
export function measureMeshGap(
  first: IMeshGapSurface,
  second: IMeshGapSurface,
): number {
  const best: IMeshGapBest = { distance2: Infinity };
  const scratch: Float64Array = new Float64Array(3);
  visitMeshGap(first.root, second.root, best, scratch);
  return best.distance ?? Math.sqrt(best.distance2);
}
