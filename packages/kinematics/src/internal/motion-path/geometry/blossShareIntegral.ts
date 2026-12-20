/**
 * The integral of the Bloss share from 0, `t³ − t⁴ / 2`.
 */
export function blossShareIntegral(ratio: number): number {
  return ratio * ratio * ratio * (1 - ratio / 2);
}
