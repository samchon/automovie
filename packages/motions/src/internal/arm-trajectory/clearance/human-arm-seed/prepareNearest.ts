import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";

/**
 * Find the nearest frame to a sample on the ascending frame grid.
 */
export function prepareNearest(times: readonly number[]): (t: number) => number {
  const last: number = times.length - 1;
  const atOrAfter: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
      times.length,
      (index: number): number => times[index]!,
    );
  return (t: number): number => {
    const high: number = Math.min(last, Math.max(1, atOrAfter(t)));
    const low: number = Math.max(0, high - 1);
    return t - times[low]! <= times[high]! - t ? low : high;
  };
}
