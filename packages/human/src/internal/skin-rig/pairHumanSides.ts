/**
 * Find the vertex that each vertex of a skin is across the median plane.
 *
 * A person whose sides are alike is meshed as one half and its exact reflection, so a pair agrees in
 * every digit and no nearest vertex is searched. Two vertices are a pair only when the faces round
 * them are each other's reflections too, because a shape's normals follow from these faces.
 *
 * Calculated: one table of the places and one sum over the corners of the faces.
 *
 * @param positions Where the vertices rest: forward, up and right.
 * @param indices The corners of the faces, three by three.
 * @returns For each vertex the one across, itself on the median plane, or -1 where the skin has none
 *   or more than one.
 */
export function pairHumanSides(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
): Int32Array {
  const count: number = positions.length / 3;
  const partners: Int32Array = new Int32Array(count).fill(-1);
  // Vertices whose places give one key hang in one chain.
  const first: Map<number, number> = new Map();
  const next: Int32Array = new Int32Array(count).fill(-1);
  for (let v: number = 0; v < count; ++v) {
    const key: number = positions[3 *
      v]! +
      1.7 * positions[3 * v +
      1]! +
      0.3 * Math.abs(positions[3 * v + 2]!);
    next[v] = first.get(key) ?? -1;
    first.set(key, v);
  }
  const crowded: number[] = [];
  for (const head of first.values())
    for (let v: number = head; v >= 0; v = next[v]!)
      for (let w: number = head; w >= 0; w = next[w]!) {
        if (positions[3 *
          v] !== positions[3 *
          w] || positions[3 * v +
          1] !== positions[3 * w +
          1] ||
          positions[3 * v + 2] !== -positions[3 * w + 2]!) continue;
        if (partners[v] === -1) partners[v] = w;
        else crowded.push(v);
      }
  for (const v of crowded) partners[v] = -1;

  // Two reflected faces name the same three pairs, so the sums over the faces round two partners agree.
  const fans: Int32Array = new Int32Array(count);
  const nameOf = (v: number): number => {
    const h: number = Math.imul(
      Math.min(v, partners[v]! < 0 ? v : partners[v]!) + 1,
      0x9e3779b1,
    );
    return h ^ (h >>> 15);
  };
  for (let at: number = 0; at < indices.length; at += 3) {
    const corners: readonly number[] = [
      indices[at]!,
      indices[at + 1]!,
      indices[at + 2]!,
    ];
    const sum: number = (nameOf(corners[0]!) +
      nameOf(corners[1]!) +
      nameOf(corners[2]!)) |
      0;
    const face: number = Math.imul(sum ^ (sum >>> 16), 0x85ebca6b);
    for (const v of corners) fans[v] = (fans[v]! + face) | 0;
  }
  return partners.map((w: number, v: number): number =>
    w >= 0 && partners[w] === v && fans[v] === fans[w] ? w : -1,
  );
}
