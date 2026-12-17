/** Compare live graph degrees, breaking ties by ordinal. */
export function precedesByDegree(
  degrees: Int32Array,
  a: number,
  b: number,
): boolean {
  return degrees[a]! < degrees[b]! || (degrees[a] === degrees[b] && a < b);
}
