/**
 * Prepare a sweep as a ratio of a slip, held in [0, 1].
 */
export function prepareSlip(slip: number): (angle: number) => number {
  return (angle: number): number => Math.min(1, Math.max(0, angle / slip));
}
