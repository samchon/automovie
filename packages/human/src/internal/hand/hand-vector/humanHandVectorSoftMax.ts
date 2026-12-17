/**
 * Maximum of two radii with one tangent: exact where they differ by more
 * than `k`, and rounded within `k` of each other by a quarter of the
 * overlap's square over `k` (Quilez's polynomial smooth maximum).
 */
export function humanHandVectorSoftMax(
  a: number,
  b: number,
  k: number,
): number {
  const h: number = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.max(a, b) + (h * h * k) / 4;
}
