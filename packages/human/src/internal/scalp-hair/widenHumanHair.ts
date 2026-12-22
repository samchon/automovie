/**
 * Displacement that doubles the width of every ribbon about its hair.
 *
 * Two successive corners make a row, one on either side of the hair. Scaled by
 * a width factor less one, the result widens hair without growing it again.
 *
 * @param positions Corners of the ribbons, three numbers each, metres.
 * @returns Three numbers per corner, metres.
 */
export function widenHumanHair(positions: ArrayLike<number>): Float32Array {
  const result: Float32Array = new Float32Array(positions.length);
  for (let row: number = 0; row < positions.length; row += 6)
    for (let i: number = row; i < row + 3; ++i) {
      const half: number = (positions[i + 3]! - positions[i]!) / 2;
      result[i] = -half;
      result[i + 3] = half;
    }
  return result;
}
