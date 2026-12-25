/**
 * The triangles of a mesh that address its vertices. An unindexed mesh gets a list only
 * when its last triangle is not whole.
 *
 * @param tell Receives what is left out.
 */
export function settleGltfIndices(
  indices: ArrayLike<number> | null,
  vertices: number,
  tell: (reason: string) => void,
): ArrayLike<number> | null {
  if (indices === null) {
    const whole: number = vertices - (vertices % 3);
    if (whole === vertices) return null;
    tell("The unindexed mesh has a partial triangle, which is left out.");
    return Uint32Array.from(
      { length: whole },
      (_: unknown, index: number): number => index,
    );
  }
  function addressed(first: number): boolean {
    for (let i: number = first; i < first + 3; ++i) {
      const index: number = indices![i]!;
      if (!Number.isInteger(index) || index < 0 || index >= vertices)
        return false;
    }
    return true;
  }
  const total: number = indices.length - (indices.length % 3);
  if (total !== indices.length)
    tell("The index list has a partial triangle, which is left out.");
  let first: number = 0;
  while (first < total && addressed(first)) first += 3;
  if (first === total)
    return total === indices.length ? indices : Array.prototype.slice.call(indices, 0, total) as number[];
  tell(
    "A triangle addresses a vertex that the mesh does not have. It is left out.",
  );
  const kept: number[] = [];
  for (let i: number = 0; i < total; i += 3)
    if (addressed(i)) kept.push(indices[i]!, indices[i + 1]!, indices[i + 2]!);
  return kept;
}
