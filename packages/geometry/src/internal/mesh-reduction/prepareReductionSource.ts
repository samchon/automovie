import type { IPreparedReductionSource } from "./IPreparedReductionSource";
import { measureReductionBounds } from "./measureReductionBounds";
import { packReductionFaces } from "./packReductionFaces";
import { prepareReductionSurface } from "./prepareReductionSurface";

/**
 * Prepare source surface bounds, per-triangle AABBs, normals, and lazy BVH slot
 * once so repeated or retry certifications against the same source reuse them.
 * A deferred preparation accepts the source bounds already returned by an
 * earlier request that skipped the search or refused the candidate.
 */
export function prepareReductionSource(
  positions: ArrayLike<number>,
  sourceIndices: ArrayLike<number>,
  bounds: IPreparedReductionSource["bounds"] = measureReductionBounds(positions, Math.floor(positions.length / 3)),
): IPreparedReductionSource {
  const verts: Int32Array | null = packReductionFaces(sourceIndices, positions.length / 3);
  if (verts === null) return { bounds, surface: null };
  return {
    bounds,
    surface: prepareReductionSurface(positions, verts, "source"),
  };
}
