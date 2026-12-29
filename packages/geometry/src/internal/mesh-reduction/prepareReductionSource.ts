import type { IPreparedReductionSource } from "./IPreparedReductionSource";
import { measureReductionBounds } from "./measureReductionBounds";
import { prepareReductionSurface } from "./prepareReductionSurface";

/**
 * Prepare source surface bounds, per-triangle AABBs, normals, and lazy BVH slot
 * once so repeated or retry certifications against the same source reuse them.
 */
export function prepareReductionSource(
  positions: ArrayLike<number>,
  sourceIndices: ArrayLike<number>,
): IPreparedReductionSource {
  const vertexCount: number = Math.floor(positions.length / 3);
  const bounds = measureReductionBounds(positions, vertexCount);
  const sourceTriangleCount: number = Math.floor(sourceIndices.length / 3);
  if (vertexCount <= 0 || sourceTriangleCount <= 0) {
    return { bounds, surface: null };
  }
  const verts: Int32Array =
    sourceIndices instanceof Int32Array
      ? sourceIndices
      : Int32Array.from(sourceIndices);
  return {
    bounds,
    surface: prepareReductionSurface(positions, verts, "source"),
  };
}
