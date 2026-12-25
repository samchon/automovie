/**
 * Add to some vertices of a mesh those that share a triangle with them.
 *
 * @param indices Three vertex indices per triangle.
 * @param vertices Vertices to start from, in any order and as often as wanted.
 * @param rings How many times their neighbours join them.
 * @returns Each vertex once, the given ones first.
 */
export function spreadMeshVertices(
  indices: ArrayLike<number>,
  vertices: Iterable<number>,
  rings: number = 1,
): number[] {
  const own: Set<number> = new Set(vertices);
  for (let ring: number = 0; ring < rings; ++ring) {
    const next: number[] = [];
    for (let t: number = 0; t < indices.length; t += 3) {
      const [a, b, c]: [number, number, number] = [
        indices[t]!,
        indices[t + 1]!,
        indices[t + 2]!,
      ];
      if (own.has(a) || own.has(b) || own.has(c)) next.push(a, b, c);
    }
    for (const vertex of next) own.add(vertex);
  }
  return [...own];
}
