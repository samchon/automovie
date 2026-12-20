/**
 * Prepare scalar interpolation with exact finite endpoints.
 *
 * Ratios outside [0, 1] extrapolate.
 */
export function prepareLerp(
  from: number,
  to: number,
): (ratio: number) => number {
  return (ratio: number): number => from * (1 - ratio) + to * ratio;
}
