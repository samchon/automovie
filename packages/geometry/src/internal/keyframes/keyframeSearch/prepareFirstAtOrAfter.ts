/**
 * Prepare the search for the first key at or after a time.
 *
 * Keys must be nondecreasing. Equal times select the first matching key, so
 * this can find the earliest ending span at a shared boundary. To sample the
 * span itself, also compare the time to the selected span's start.
 *
 * @reference [Godot](https://github.com/godotengine/godot): the search of the lower
 * bound
 * @param length The number of keys, which may be zero.
 * @param timeAt The time of a key, in seconds, by its zero-based index.
 * @returns A reader of the first qualifying index at `t` seconds, or `length`
 *   when none qualifies.
 */
export function prepareFirstAtOrAfter(
  length: number,
  timeAt: (index: number) => number,
): (t: number) => number {
  // Godot's lower-bound Span::bisect (core/templates/span.h).
  return (t: number): number => {
    let low: number = 0;
    let high: number = length;
    while (low < high) {
      const middle: number = low + Math.floor((high - low) / 2);
      if (timeAt(middle) < t) low = middle + 1;
      else high = middle;
    }
    return low;
  };
}
