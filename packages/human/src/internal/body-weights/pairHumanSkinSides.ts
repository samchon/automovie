/**
 * Find every vertex's exact reflection across z = 0.
 *
 * @param coincident First vertex of every vertex's seam copies. Copies are one
 *   vertex and take the reflection of their first.
 * @returns The reflected vertex, the vertex itself on the plane, or -1 where
 *   the skin has no reflection or several vertices share a place.
 */
export function pairHumanSkinSides(
  positions: ArrayLike<number>, coincident: ArrayLike<number>,
): Int32Array {
  const pairs: Int32Array = new Int32Array(positions.length / 3).fill(-1);
  const places: Map<string, [left: number, right: number]> = new Map();
  for (let v = 0; v < pairs.length; ++v) {
    if (coincident[v] !== v) continue;
    const z: number = positions[3 * v + 2]!;
    if (z === 0) {
      pairs[v] = v;
      continue;
    }
    const key: string = `${positions[3 * v]},${positions[3 * v + 1]},${Math.abs(z)}`;
    let place: [number, number] | undefined = places.get(key);
    if (!place) places.set(key, (place = [-1, -1]));
    // The left side has the negative z. A shared place has no vertex to answer for it.
    const side: 0 | 1 = z < 0 ? 0 : 1;
    place[side] = place[side] === -1 ? v : -2;
  }
  for (const [left, right] of places.values())
    if (left >= 0 && right >= 0) {
      pairs[left] = right;
      pairs[right] = left;
    }
  return pairs.map((_, v) => pairs[coincident[v]!]!);
}
