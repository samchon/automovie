import type { AutoMovieEngineKeyframeSearch } from "../../../math/AutoMovieEngineKeyframeSearch";

type Tie = AutoMovieEngineKeyframeSearch.Tie;

/**
 * Prepare the search for the lower index of the segment around a time on an
 * ordered clock.
 *
 * Provide at least two strictly increasing finite keys and a finite time.
 * Out-of-range times select the nearest end segment. An exact interior key
 * uses the preceding or following segment according to exactKey.
 */
export function prepareSegment(
  length: number,
  timeAt: (index: number) => number,
  exactKey: Tie,
): (t: number) => number {
  const final: number = length - 2;
  const next: boolean = exactKey === "next";
  return (t: number): number => {
    let low: number = 0;
    let high: number = final;
    while (low < high) {
      const middle: number = low + Math.ceil((high - low) / 2);
      const time: number = timeAt(middle);
      if (time < t || (time === t && next)) low = middle;
      else high = middle - 1;
    }
    return low;
  };
}
