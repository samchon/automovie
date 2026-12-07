/**
 * Prepare the search for the first key strictly after a time, as C++'s
 * `std::upper_bound` does.
 *
 * Keys must be nondecreasing. Every key equal to the time is passed over, so
 * this finds the first span that starts after a shared boundary.
 *
 * @param length The number of keys, which may be zero.
 * @param timeAt The time of a key, in seconds, by its zero-based index.
 * @returns A reader of the first qualifying index at `t` seconds, or `length`
 *   when none qualifies.
 */
export function prepareFirstAfter(
  length: number,
  timeAt: (index: number) => number,
): (t: number) => number {
  return (t: number): number => {
    let low: number = 0;
    let high: number = length;
    while (low < high) {
      const middle: number = low + Math.floor((high - low) / 2);
      if (timeAt(middle) <= t) low = middle + 1;
      else high = middle;
    }
    return low;
  };
}
