/*
 * The squared share of a clinical range a departure takes, the term the
 * strain sums; a fixed axis contributes nothing.
 * Parameter value: The departure from the hanging arm's angle, degrees.
 * Parameter of: The axis's half range, degrees, or null for a fixed axis.
 * Returns: The unitless square.
 */
export function humanBendStrainShare(value: number, of: number | null): number {
  return of === null ? 0 : (value / of) ** 2;
}
