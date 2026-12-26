/**
 * Whether two sets of times give every moment the same second.
 *
 * A moment that never comes does so in both of them.
 *
 * @param tolerance Seconds within which two times are one.
 */
export function isSameSeconds(
  a: Float64Array,
  b: Float64Array,
  tolerance: number,
): boolean {
  return a.every((second, moment) => {
    const other: number = b[moment]!;
    return second === other || Math.abs(second - other) <= tolerance;
  });
}
