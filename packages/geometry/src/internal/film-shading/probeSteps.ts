/** Measure a world displacement in grid steps without overflowing the span. */
export function probeSteps(value: number, origin: number, spacing: number): number {
  const span: number = value - origin;
  // Opposite extremes can overflow before division by a large pitch.
  return Math.abs(span) === Infinity
    ? (value * 0.5 - origin * 0.5) / (spacing * 0.5)
    : span / spacing;
}
