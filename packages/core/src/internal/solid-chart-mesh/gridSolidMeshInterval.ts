/*
 * Locate the closed grid interval used for residual sampling-cell exclusion.
 */
export function gridSolidMeshInterval(
  values: readonly number[],
  value: number,
  periodic: boolean = false,
): number {
  if (periodic && value >= values[values.length - 1]!) return values.length - 1;
  let first: number = 0;
  let last: number = values.length - 1;
  while (last - first > 1) {
    const middle: number = Math.floor((first + last) / 2);
    if (value < values[middle]!) last = middle;
    else first = middle;
  }
  return first;
}
