/*
 * Sum then divide a nonempty illuminance list in stored order; the positive
 * admitted grid count supplies nonemptiness. This binary64 mean has ordinary
 * summation error.
 *
 * At most two O(N) folds use constant extra storage, with no copy, cache or
 * retained list.
 */
export function averageIlluminance(values: readonly number[]): number {
  const sum: number = values.reduce(
    (total: number, value: number): number => total + value,
    0,
  );
  // Finite illuminances can sum past binary64 although their mean cannot, so
  // an overflowed sum is folded again from terms divided first. An infinite
  // term keeps the mean infinite either way.
  return Math.abs(sum) !== Infinity
    ? sum / values.length
    : values.reduce(
        (total: number, value: number): number => total + value / values.length,
        0,
      );
}
