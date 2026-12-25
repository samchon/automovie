/**
 * Find where a value would be inserted into nondecreasing numbers, as
 * `numpy.searchsorted` does.
 *
 * `"left"` gives the first key at or above the value and `"right"` the first
 * key above it. Both give `length` when no key qualifies. A read allocates
 * nothing. Keys read through an accessor use `prepareFirstAtOrAfter` and
 * `prepareFirstAfter`.
 *
 * @reference [NumPy](https://github.com/numpy/numpy): what the two sides mean
 * @param keys The nondecreasing keys.
 * @param value The value to place.
 * @param side The side of equal keys the value is placed on.
 * @param length How many leading keys to search, all by default.
 * @returns The insertion index, from zero through `length`.
 */
export function searchSorted(
  keys: ArrayLike<number>,
  value: number,
  side: "left" | "right",
  length: number = keys.length,
): number {
  const right: boolean = side === "right";
  let low: number = 0;
  let high: number = length;
  while (low < high) {
    const middle: number = (low + high) >>> 1;
    const key: number = keys[middle]!;
    if (key < value || (right && key === value)) low = middle + 1;
    else high = middle;
  }
  return low;
}
