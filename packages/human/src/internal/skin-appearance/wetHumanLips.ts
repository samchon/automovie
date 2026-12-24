/**
 * Share of the lip's own colour that every vertex of the oral lining keeps by its
 * distance from the rim where the lips end.
 *
 * The dry vermilion meets the wet lip where closed lips touch, and the wet lip
 * runs into the mucosa behind it without an edge. The share is therefore whole at
 * the rim and falls smoothly from `WHOLE` to `GONE` behind it.
 *
 * The distance is straight, to the nearest corner off the lining of a triangle
 * that joins both.
 *
 * @param coordinates Three surface coordinates per vertex, the owner first.
 * @param positions Flat rest positions, metres.
 * @param indices Its triangles.
 * @param inLining One per owner of the oral lining.
 * @returns Share per vertex, zero off the lining.
 */
export function wetHumanLips(
  coordinates: ArrayLike<number>,
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
  inLining: Uint8Array,
): Float32Array {
  function lined(vertex: number): boolean {
    return inLining[coordinates[3 * vertex]!] === 1;
  }
  const rim: Set<number> = new Set();
  for (let i: number = 0; i < indices.length; i += 3) {
    const corners: number[] = [indices[i]!, indices[i + 1]!, indices[i + 2]!];
    if (!corners.some(lined)) continue;
    for (const v of corners) if (!lined(v)) rim.add(v);
  }
  const wet: Float32Array = new Float32Array(positions.length / 3);
  for (let v: number = 0; v < wet.length; ++v) {
    if (!lined(v)) continue;
    let near: number = Infinity;
    for (const r of rim)
      near = Math.min(near, Math.hypot(
        positions[3 * v]! - positions[3 * r]!,
        positions[3 * v + 1]! - positions[3 * r + 1]!,
        positions[3 * v + 2]! - positions[3 * r + 2]!,
      ));
    const t: number = Math.max(0, Math.min(1, (near - WHOLE) / (GONE - WHOLE)));
    wet[v] = 1 - t * t * (3 - 2 * t);
  }
  return wet;
}

/**
 * ESTIMATE: distance behind the rim up to which the lip keeps its colour, metres.
 * Lips at rest that stand 0.7 mm apart show the lining to a depth of 2.4 mm.
 */
const WHOLE: number = 0.0025;

/** ESTIMATE: distance behind the rim at which only the lining's colour is left, metres. */
const GONE: number = 0.005;
