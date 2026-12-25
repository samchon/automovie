/**
 * The vertices around one vertex, in the order in which its faces run.
 *
 * @param faces Vertex triples of the mesh.
 * @param star The faces of the vertex.
 * @returns Null where the faces close no single ring.
 */
export function chainStar(
  faces: ArrayLike<number>,
  star: readonly number[],
  vertex: number,
): number[] | null {
  const next: Map<number, number> = new Map();
  for (const f of star) {
    const at: number = faces[3 * f] === vertex
      ? 0
      : faces[3 * f + 1] === vertex
        ? 1
        : 2;
    next.set(faces[3 * f + (at + 1) % 3]!, faces[3 * f + (at + 2) % 3]!);
  }
  const ring: number[] = [];
  for (
    let v: number | undefined = next.keys().next().value;
    v !== undefined && ring.length < star.length;
    v = next.get(v)
  ) {
    ring.push(v);
    if (next.get(v) === ring[0])
      return ring.length === star.length ? ring : null;
  }
  return null;
}
