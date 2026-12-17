/** Allow only arithmetic roundoff when comparing one-sided key data. */
export function isSameHumanGroupTurnKey(a: number, b: number): boolean {
  return Math.abs(a - b) / Math.max(1, Math.abs(a), Math.abs(b)) <=
    64 * Number.EPSILON;
}
