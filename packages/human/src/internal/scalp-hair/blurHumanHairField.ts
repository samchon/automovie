/**
 * Smooth a square field by three running means each way, close to a Gaussian.
 *
 * @param field Values row by row, unchanged.
 * @param width Cells of an edge.
 * @param reach Cells to each side of a mean.
 */
export function blurHumanHairField(
  field: Float32Array,
  width: number,
  reach: number,
): Float32Array {
  let from: Float32Array = field.slice();
  let to: Float32Array = new Float32Array(field.length);
  const share: number = 1 / (2 * reach + 1);
  for (let pass: number = 0; pass < 6; ++pass) {
    // Each pass turns the field over its diagonal, so the next takes the other way.
    for (let row: number = 0; row < width; ++row) {
      let sum: number = 0;
      for (let i: number = 0; i < reach; ++i) sum += from[width * row + i]!;
      for (let i: number = 0; i < width; ++i) {
        if (i + reach < width) sum += from[width * row + i + reach]!;
        if (i - reach > 0) sum -= from[width * row + i - reach - 1]!;
        to[width * i + row] = share * sum;
      }
    }
    [from, to] = [to, from];
  }
  return from;
}
