/**
 * Fraction of a triangle's area where a linearly interpolated value is
 * positive, from its corner values.
 *
 * With one positive corner `p`, the positive part is that corner's triangle
 * cut at fractions `p/(p-q)` and `p/(p-r)` of its two edges, so its area scales
 * by their product. With two, it is the complement of the same construction at
 * the remaining corner.
 */
export function insideFraction(a: number, b: number, c: number): number {
  const positive: number = (a > 0 ? 1 : 0) + (b > 0 ? 1 : 0) + (c > 0 ? 1 : 0);
  if (positive === 0) return 0;
  if (positive === 3) return 1;
  if (positive === 1) {
    const [p, q, r]: [number, number, number] =
      a > 0 ? [a, b, c] : b > 0 ? [b, c, a] : [c, a, b];
    return (p / (p - q)) * (p / (p - r));
  }
  const [n, p, q]: [number, number, number] =
    a <= 0 ? [a, b, c] : b <= 0 ? [b, c, a] : [c, a, b];
  return 1 - (n / (n - p)) * (n / (n - q));
}
