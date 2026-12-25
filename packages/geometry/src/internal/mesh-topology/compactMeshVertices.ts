import type { ICompactMeshVertices } from "./ICompactMeshVertices";

/**
 * Drop the vertices that no triangle uses.
 *
 * The kept ones hold their order, and two at one place stay two, for a seam
 * keeps its rows. The caller copies the attributes of `vertices` and reads its
 * triangles through `rows`.
 *
 * Method of Open3D v0.19.0, TriangleMesh::RemoveUnreferencedVertices.
 * https://github.com/isl-org/Open3D/blob/v0.19.0/cpp/open3d/geometry/TriangleMesh.cpp#L719-L759
 * Open3D, copyright (c) 2018-2023 www.open3d.org, MIT license.
 * https://github.com/isl-org/Open3D/blob/v0.19.0/LICENSE
 *
 * @reference [Open3D](https://github.com/isl-org/Open3D): the removal of unused
 * vertices
 * @param count Number of vertices.
 * @param indices Vertex indices of the triangles; one outside the vertices
 *   throws.
 */
export function compactMeshVertices(
  count: number,
  indices: ArrayLike<number>,
): ICompactMeshVertices {
  const rows: Int32Array = new Int32Array(count).fill(-1);
  for (let k: number = 0; k < indices.length; ++k) {
    const vertex: number = indices[k]!;
    if (rows[vertex] === undefined)
      throw new Error(`A triangle uses a missing vertex ${vertex}.`);
    rows[vertex] = 0;
  }
  const vertices: Int32Array = new Int32Array(
    rows.reduce((sum: number, row: number): number => sum + row + 1, 0),
  );
  let next: number = 0;
  for (let vertex: number = 0; vertex < count; ++vertex) {
    if (rows[vertex] === -1) continue;
    vertices[next] = vertex;
    rows[vertex] = next++;
  }
  return { vertices, rows };
}
