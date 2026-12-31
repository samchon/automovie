/** Interpolate a crossing even when opposite endpoints overflow their difference. */
export function sectionCoordinate(a: number, b: number, weight: number): number {
  if (weight === 1) return b;
  const span: number = b - a;
  return Math.abs(span) === Infinity
    ? (1 - weight) * a + weight * b
    : a + weight * span;
}
