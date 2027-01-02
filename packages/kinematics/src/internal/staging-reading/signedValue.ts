/**
 * Map a signed value through a rig symmetry without introducing a negative zero at the origin.
 * A reflected direction reverses nonzero displacement and keeps the sign of a zero as declared.
 */
export function signedValue(factor: number, value: number): number {
  return value === 0 ? value : factor * value;
}
