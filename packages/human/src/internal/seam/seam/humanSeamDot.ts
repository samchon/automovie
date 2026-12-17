/**
 * Dot product, summed from the first term in index order.
 */
export function humanSeamDot(
  a: readonly number[],
  b: readonly number[],
): number {
  let s: number = a[0]! * b[0]!;
  for (let k: number = 1; k < a.length; k++) s += a[k]! * b[k]!;
  return s;
}
