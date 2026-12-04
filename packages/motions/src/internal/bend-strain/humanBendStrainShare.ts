/**
 * Square an angle's departure as a share of its clinical half range.
 *
 * A fixed axis contributes zero.
 *
 * @param value The departure from the hanging arm's angle, degrees.
 *
 * @param of The axis's half range, degrees, or null for a fixed axis.
 *
 * @returns The unitless square.
 */
export function humanBendStrainShare(value: number, of: number | null): number {
  return of === null ? 0 : (value / of) ** 2;
}
