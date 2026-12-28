/**
 * Prepare the means of sums that several fields hold on the same texels.
 *
 * A field becomes the mean at each texel with weight. One without weight takes the mean of
 * the nearest square around it that has some. The weights of the squares are the same for
 * every field, so they are summed once here.
 *
 * @param weights Weight of every texel, row by row.
 * @param size Edge of the square image, a power of two.
 * @returns Writes the means of one field of sums over it.
 */
export function prepareHumanTexelFill(
  weights: ArrayLike<number>,
  size: number,
): (field: Float32Array) => void {
  const masses: Float32Array[] = [Float32Array.from(weights)];
  for (let edge: number = size; edge > 1; edge /= 2) masses.push(halve(masses.at(-1)!, edge));
  return (field: Float32Array): void => {
    const levels: Float32Array[] = [field];
    for (let edge: number = size; edge > 1; edge /= 2) levels.push(halve(levels.at(-1)!, edge));
    const top: number = levels.length - 1;
    levels[top]![0]! /= masses[top]![0]! || 1;
    for (let level: number = top - 1; level >= 0; --level) {
      const [own, weight, around]: Float32Array[] = [levels[level]!, masses[level]!, levels[level + 1]!];
      const edge: number = size / (1 << level);
      for (let i: number = 0; i < own!.length; ++i)
        own![i] = weight![i]! > 0 ? own![i]! / weight![i]! : around![squareOf(i, edge)]!;
    }
  };
}

/** The sums over squares of four texels. */
function halve(field: Float32Array, edge: number): Float32Array {
  const out: Float32Array = new Float32Array(field.length / 4);
  for (let i: number = 0; i < field.length; ++i) out[squareOf(i, edge)]! += field[i]!;
  return out;
}

/** The square of four texels that holds one of them. */
function squareOf(i: number, edge: number): number {
  return (edge / 2) * (Math.floor(i / edge) >> 1) + ((i % edge) >> 1);
}
