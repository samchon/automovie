/**
 * Read the least Y of points that are turned by the rows of a rotation matrix.
 *
 * @param coords Three coordinates per point.
 */
export function lowestTurnedPoint(
  coords: Float64Array,
  matrix: Float64Array,
): number {
  const m10: number = matrix[3]!;
  const m11: number = matrix[4]!;
  const m12: number = matrix[5]!;
  let minimum: number = Infinity;
  for (let o: number = 0; o < coords.length; o += 3) {
    const y: number =
      m10 * coords[o]! + m11 * coords[o + 1]! + m12 * coords[o + 2]!;
    if (y < minimum) minimum = y;
  }
  return minimum;
}
