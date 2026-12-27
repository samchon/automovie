/**
 * Take rows of equal width out of a list of numbers, in the asked order.
 *
 * @param rows Numbers of the rows. That of no row gives zeros.
 */
export function pickRows(
  numbers: Float64Array,
  rows: Int32Array,
  width: number,
): Float64Array {
  const picked: Float64Array = new Float64Array(width * rows.length);
  rows.forEach((row, index): void => {
    if (row >= 0)
      picked.set(numbers.subarray(width * row, width * (row + 1)), width * index);
  });
  return picked;
}
