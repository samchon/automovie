/**
 * Map negative zero to positive zero while leaving every other number unchanged.
 *
 * @param value The numeric value to normalize.
 * @returns Positive zero when `value` is zero, otherwise `value`.
 */
export function canonicalizeZero(value: number): number {
  return value === 0 ? 0 : value;
}
