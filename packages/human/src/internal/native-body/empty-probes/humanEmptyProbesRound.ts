/**
 * A number to a hundredth, for a derivation's text.
 */
export function humanEmptyProbesRound(value: number): number {
  return Math.round(value * 100) / 100;
}
