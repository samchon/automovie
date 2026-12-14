import type { IAutoMovieConstructionRealization } from "@automovie/interface";

/**
 * Copy the indexed surface before evaluating any skin vertex fields.
 *
 * Trimming may remove the final triangle incident to a construction point.
 * Such a point cannot be attached to a skin triangle and cannot define the
 * endpoints of the retained material chart. Follow Open3D v0.19.0,
 * TriangleMesh::RemoveUnreferencedVertices. Mark the incident rows, copy
 * positions and their attributes in original order and remap every triangle.
 * Reuse the mark table for the new indices. Distinct chart rows at a seam
 * survive even when their rest positions coincide.
 * https://github.com/isl-org/Open3D/blob/v0.19.0/cpp/open3d/geometry/TriangleMesh.cpp#L719-L759
 * Open3D, copyright (c) 2018-2023 www.open3d.org, MIT license.
 * https://github.com/isl-org/Open3D/blob/v0.19.0/LICENSE
 *
 * Positions and indices become the prepared mesh's own arrays. The input
 * charts and owner labels are read-only during preparation.
 */
export function copyHumanSkinSurface(
  source: IAutoMovieConstructionRealization.IMesh,
): IAutoMovieConstructionRealization.IMesh {
  const count: number = source.positions.length / 3;
  const remap: Int32Array = new Int32Array(count);
  let used: number = 0;
  for (const vertex of source.indices) {
    if (remap[vertex] === undefined)
      throw new Error(`Skin triangle references a missing vertex ${vertex}.`);
    if (remap[vertex] === 0) {
      remap[vertex] = 1;
      ++used;
    }
  }
  if (used === count)
    return {
      positions: Array.from(source.positions),
      indices: Array.from(source.indices),
      coordinates: source.coordinates,
      owners: source.owners,
    };

  const positions: number[] = new Array<number>(3 * used);
  const coordinates: number[] = new Array<number>(3 * used);
  let next: number = 0;
  for (let v: number = 0; v < count; ++v) {
    if (remap[v] === 0) continue;
    remap[v] = next;
    for (let k: number = 0; k < 3; ++k) {
      positions[3 * next + k] = source.positions[3 * v + k]!;
      coordinates[3 * next + k] = source.coordinates[3 * v + k]!;
    }
    ++next;
  }
  return {
    positions,
    indices: source.indices.map((v: number): number => remap[v]!),
    coordinates,
    owners: source.owners,
  };
}
