/** Require whole triangles whose indices belong to the admitted vertex range. */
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
