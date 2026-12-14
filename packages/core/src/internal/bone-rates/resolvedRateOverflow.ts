/*
 * Whether a value computed from typed finite input left binary64's range. The
 * solver reports such a result as unrepresentable rather than return it.
 */
export function resolvedRateOverflow(value: number): boolean {
  return Math.abs(value) === Infinity;
}
