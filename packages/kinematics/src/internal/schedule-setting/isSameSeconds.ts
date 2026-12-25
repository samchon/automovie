/**
 * Whether two sets of times give every moment the same second.
 *
 * A moment that never comes has no second in either of them.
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
    return Number.isNaN(second)
      ? Number.isNaN(other)
      : Math.abs(second - other) <= tolerance;
  });
}
