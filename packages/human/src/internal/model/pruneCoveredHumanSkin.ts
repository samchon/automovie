import type { IAutoMovieMesh } from "@automovie/interface";

import type { IHumanPrunedMesh } from "../skin-charts/IHumanPrunedMesh";
import { pruneHumanSkinMeshVertices } from "../skin-charts/pruneHumanSkinMeshVertices";

/**
 * Atomically prune skin vertices whose every incident triangle is fully
 * covered by opaque garment layers, delegating synchronized attribute, rig,
 * morph-target, contact and coordinate slicing to `pruneHumanSkinMeshVertices`.
 *
 * A vertex incident to any uncovered triangle (or not referenced by any
 * triangle) is always retained so garment hems and silhouettes never open gaps.
 *
 * @param mesh Immutable prepared skin mesh.
 * @param coveredTriangles Zero-based triangle indices fully covered by opaque garments.
 * @param coordinates Optional flat `[owner, station, phase]` per vertex to slice in lockstep.
 */
export function pruneCoveredHumanSkin(
  mesh: IAutoMovieMesh,
  coveredTriangles: Iterable<number>,
  coordinates?: ArrayLike<number>,
): IHumanPrunedMesh {
  const positions: ArrayLike<number> = mesh.positions;
  const indices: ArrayLike<number> | null = mesh.indices;
  const vertexCount: number = (positions.length / 3) | 0;
  const keepMask: Uint8Array = new Uint8Array(vertexCount).fill(1);
  // Without indices the vertices themselves are the corners, in their order.
  const faceCount: number = ((indices?.length ?? vertexCount) / 3) | 0;
  const covered: Uint8Array = new Uint8Array(faceCount);
  let coveredCount: number = 0;
  for (const tri of coveredTriangles) {
    if (!(Number.isInteger(tri) && 0 <= tri && tri < faceCount)) {
      throw new RangeError(
        `pruneCoveredHumanSkin: covered triangle index ${String(tri)} is outside [0, ${faceCount}).`,
      );
    }
    if (covered[tri] === 0) {
      covered[tri] = 1;
      ++coveredCount;
    }
  }
  if (coveredCount === 0)
    return pruneHumanSkinMeshVertices(mesh, keepMask, coordinates);

  // Mark vertices touched by at least one covered triangle as candidates, then
  // unconditionally protect every vertex belonging to any uncovered triangle.
  const hasCovered: Uint8Array = new Uint8Array(vertexCount);
  const hasUncovered: Uint8Array = new Uint8Array(vertexCount);
  for (let f: number = 0; f < faceCount; ++f) {
    const o: number = 3 * f;
    const a: number = indices ? indices[o]! : o;
    const b: number = indices ? indices[o + 1]! : o + 1;
    const c: number = indices ? indices[o + 2]! : o + 2;
    if (covered[f] === 1) {
      hasCovered[a] = 1;
      hasCovered[b] = 1;
      hasCovered[c] = 1;
    } else {
      hasUncovered[a] = 1;
      hasUncovered[b] = 1;
      hasUncovered[c] = 1;
    }
  }
  for (let v: number = 0; v < vertexCount; ++v)
    if (hasCovered[v] === 1 && hasUncovered[v] === 0) keepMask[v] = 0;

  return pruneHumanSkinMeshVertices(mesh, keepMask, coordinates);
}
