/** Prefer a full step, then the farther endpoint of a narrower interval. */
export function probeHumanSize(value: number, low: number, high: number, step: number): number {
  const above: number = value + step;
  if (above > value && above <= high) return above;
  const below: number = value - step;
  if (below < value && below >= low) return below;
  return high - value >= value - low ? high : low;
}
