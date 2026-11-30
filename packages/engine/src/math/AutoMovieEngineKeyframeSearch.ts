/** Find keys and adjoining segments on ordered sample clocks. */
export namespace AutoMovieEngineKeyframeSearch {
  /** Choose which segment owns an exact interior key. */
  export type Tie = "previous" | "next";

  /**
   * Find the first key at or after a sample time.
   *
   * Keys must be nondecreasing. Equal times select the first matching key, so
   * this can find the earliest ending span at a shared boundary. To sample the
   * span itself, also compare the sample time to the selected span's start.
   *
   * @param length The number of keys, which may be zero.
   * @param timeAt The time of a key, in seconds, by its zero-based index.
   * @param time The sample time, in seconds.
   * @returns The first qualifying index, or `length` when none qualifies.
   */
  export function firstAtOrAfter(
    length: number,
    timeAt: (index: number) => number,
    time: number,
  ): number {
    // Godot's lower-bound Span::bisect (core/templates/span.h).
    let low: number = 0;
    let high: number = length;
    while (low < high) {
      const middle: number = low + Math.floor((high - low) / 2);
      if (timeAt(middle) < time) low = middle + 1;
      else high = middle;
    }
    return low;
  }

  /**
   * Find the lower index of the segment around a time on an ordered clock.
   *
   * Provide at least two strictly increasing finite keys and a finite sample
   * time. Out-of-range times select the nearest end segment. An exact interior
   * key uses the preceding or following segment according to exactKey.
   */
  export function segment(
    length: number,
    timeAt: (index: number) => number,
    time: number,
    exactKey: Tie,
  ): number {
    let low: number = 0;
    let high: number = length - 2;
    while (low < high) {
      const middle: number = low + Math.ceil((high - low) / 2);
      const key: number = timeAt(middle);
      if (key < time || (key === time && exactKey === "next")) low = middle;
      else high = middle - 1;
    }
    return low;
  }
}
