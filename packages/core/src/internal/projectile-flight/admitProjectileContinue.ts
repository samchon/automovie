/**
 * Refuse a declared number outside its range.
 */
export function admitProjectileContinue(
  name: string,
  value: number,
  maximum?: number,
): void {
  if (value < 0 || (maximum !== undefined && value > maximum)) {
    const range: string =
      maximum === undefined ? "non-negative" : `between 0 and ${maximum}`;
    throw new RangeError(
      `projectile ${name} must be ${range}, but was ${value}`,
    );
  }
}
