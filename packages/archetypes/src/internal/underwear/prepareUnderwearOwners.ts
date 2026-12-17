/**
 * Assign each vertex and edge of a layer to one triangle, so a list of
 * triangle pairs names each point-triangle and edge-edge pair once.
 *
 * Bit k of a triangle's mask marks its corner k, the vertex's first use.
 * Bit 3 + k marks its edge from corner k to corner k + 1, owned by its
 * increasing direction or, on a cut, by its only one. The masks depend on
 * the triangles alone.
 */
export function prepareUnderwearOwners(
  indices: ArrayLike<number>,
  count: number,
): Uint8Array {
  const faces: number = indices.length / 3;
  const owners: Uint8Array = new Uint8Array(faces);
  const used: Uint8Array = new Uint8Array(count);
  for (let i: number = 0; i < indices.length; ++i) {
    const v: number = indices[i]!;
    if (used[v]) continue;
    used[v] = 1;
    owners[(i - i % 3) / 3]! |= 1 << i % 3;
  }
  // Directed edges grouped by their first vertex.
  const first: Int32Array = new Int32Array(count + 1);
  const ends: Int32Array = new Int32Array(indices.length);
  for (let i: number = 0; i < indices.length; ++i) ++first[indices[i]! + 1]!;
  for (let v: number = 0; v < count; ++v) first[v + 1]! += first[v]!;
  for (let i: number = 0; i < indices.length; ++i) {
    const next: number = i % 3 === 2 ? i - 2 : i + 1;
    ends[first[indices[i]!]!++] = indices[next]!;
  }
  for (let v: number = count; v > 0; --v) first[v] = first[v - 1]!;
  first[0] = 0;
  for (let i: number = 0; i < indices.length; ++i) {
    const a: number = indices[i]!;
    const b: number = indices[i % 3 === 2 ? i - 2 : i + 1]!;
    let owned: boolean = a < b;
    if (!owned) {
      owned = true;
      for (let j: number = first[b]!; j < first[b + 1]!; ++j)
        if (ends[j] === a) {
          owned = false;
          break;
        }
    }
    if (owned) owners[(i - i % 3) / 3]! |= 8 << i % 3;
  }
  return owners;
}
