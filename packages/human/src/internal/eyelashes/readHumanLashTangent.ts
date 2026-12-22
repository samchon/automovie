/**
 * Write the root position and unit margin tangent of a lash on a ciliary edge.
 *
 * The root interpolates the edge's corners. The tangent interpolates the two
 * corners' unit chords across their neighbours, so it turns continuously
 * along the ciliary line instead of jumping at each vertex; at a canthus the
 * missing neighbour is the corner itself and the chord is the edge.
 *
 * @param positions Skin positions, three per vertex, metres.
 * @param edge Ciliary vertices before, at the start of, at the end of and
 *   after the edge, medial to lateral.
 * @param weight Position along the edge from its start.
 * @param out Receives the root in 0 to 2 and the tangent in 3 to 5.
 * @returns Whether both chords and their blend have nonzero finite length.
 */
export function readHumanLashTangent(
  positions: ArrayLike<number>,
  edge: readonly [number, number, number, number],
  weight: number,
  out: Float64Array,
): boolean {
  const [before, start, end, after]: readonly [number, number, number, number] = edge;
  let x: number = 0;
  let y: number = 0;
  let z: number = 0;
  for (
    const [from, to, share] of
    [
      [before, end, 1 - weight],
      [start, after, weight],
    ] as const
  ) {
    const dx: number = positions[3 * to]! - positions[3 * from]!;
    const dy: number = positions[3 * to + 1]! - positions[3 * from + 1]!;
    const dz: number = positions[3 * to + 2]! - positions[3 * from + 2]!;
    const length: number = Math.hypot(dx, dy, dz);
    // Detect overflow from the ciliary chord hypotenuse.
    if (length <= 0 || length === Infinity) return false;
    x += (share * dx) / length;
    y += (share * dy) / length;
    z += (share * dz) / length;
  }
  const norm: number = Math.hypot(x, y, z);
  // Detect overflow from blending the two unit chords.
  if (norm <= 0 || norm === Infinity) return false;
  for (let k: number = 0; k < 3; ++k)
    out[k] =
      positions[3 * start +
      k]! + weight * (positions[3 * end +
      k]! -
      positions[3 * start +
      k]!);
  out[3] = x / norm;
  out[4] = y / norm;
  out[5] = z / norm;
  return true;
}
