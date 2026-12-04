import type { IAutoMovieMesh } from "@automovie/interface";

/**
 * The triangle index run a mesh carries, refused rather than read past its
 * end.
 *
 * An index array that is not a whole number of triangles, or that names a
 * vertex the mesh does not carry, would otherwise read `undefined` and emit
 * `NaN` positions and a `NaN` volume that no downstream check attributes back
 * to the malformed input. A mesh without indices is read as consecutive
 * triangles `0, 1, 2, ...` over its vertices.
 *
 * Positions are not checked for finiteness; callers that need coordinates
 * check them separately.
 *
 * @param mesh Mesh to read.
 * @param label Name the error messages give the mesh.
 * @returns The mesh's own `indices` array, not a copy, or a new consecutive
 *   run when it has none; callers must not mutate it.
 * @throws Error when positions are not whole xyz triples, indices are not
 *   whole triangles, or an index is not a safe integer inside the vertex
 *   range.
 */
export function triangleIndicesOf(
  mesh: IAutoMovieMesh,
  label: string,
): number[] {
  if (mesh.positions.length % 3 !== 0)
    throw new Error(`${label} needs positions in whole xyz triples`);
  const vertices: number = mesh.positions.length / 3;
  const indices: number[] =
    mesh.indices ??
    Array.from(
      { length: vertices },
      (_: unknown, index: number): number => index,
    );
  validateTriangleIndices(indices, vertices, label);
  return indices;
}

/* Validate one triangle index run against its admitted vertex cardinality. */
export function validateTriangleIndices(
  indices: readonly number[],
  vertices: number,
  label: string,
): void {
  if (indices.length % 3 !== 0)
    throw new Error(`${label} needs triangle indices in threes`);
  for (const index of indices)
    if (Math.trunc(index) !== index || index < 0 || index >= vertices)
      throw new Error(`${label} indexes a vertex the mesh does not carry`);
}
