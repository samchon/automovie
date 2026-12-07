// Cramer's rule on [[a, b], [c, d]] x = r.
export function solve2(
  a: number,
  b: number,
  c: number,
  d: number,
  r: readonly [number, number],
): [number, number] | null {
  const det: number = a * d - b * c;
  if (Math.abs(det) <= 1e-14 * (Math.abs(a * d) + Math.abs(b * c)))
    return null;
  return [(r[0] * d - b * r[1]) / det, (a * r[1] - c * r[0]) / det];
}
