/**
 * List the vertices where the lips turn into the mouth: the corners off the oral
 * lining of every triangle that joins both.
 *
 * @param coordinates Three surface coordinates per vertex, the owner first.
 * @param indices Triangles of the skin.
 * @param inLining One per owner of the oral lining.
 */
export function listHumanLipRim(
  coordinates: ArrayLike<number>, indices: ArrayLike<number>, inLining: Uint8Array,
): number[] {
  const lined = (vertex: number): boolean => inLining[coordinates[3 *
    vertex]!] ===
    1;
  const rim: Set<number> = new Set();
  for (let i: number = 0; i < indices.length; i += 3) {
    const corners: number[] = [indices[i]!, indices[i + 1]!, indices[i + 2]!];
    if (!corners.some(lined)) continue;
    for (const v of corners) if (!lined(v)) rim.add(v);
  }
  return [...rim];
}
