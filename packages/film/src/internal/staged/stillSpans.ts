import type { IAutoMovieMotionInterval } from "@automovie/interface";

/**
 * Find the spans of an interval in which the speed at every sample stays at or below a limit.
 *
 * The samples divide the interval evenly and stand on both of its ends. A span runs from
 * its first still sample to its last one. What moves only between two samples is not seen,
 * and no picture that is taken at the samples shows it either.
 *
 * @param shortest Seconds of the shortest span that is given.
 * @param period Greatest number of seconds between two samples.
 */
export function stillSpans(
  interval: IAutoMovieMotionInterval,
  shortest: number,
  period: number,
  limit: number,
  speed: (second: number) => number,
): IAutoMovieMotionInterval[] {
  const { start, end } = interval;
  const spans: IAutoMovieMotionInterval[] = [];
  const count: number = Math.max(1, Math.ceil((end - start) / period - 1e-6));
  function at(sample: number): number {
    return sample === count ? end : start + (end - start) * sample / count;
  }
  let first: number = 0;
  for (let i: number = 0; i <= count + 1; ++i) {
    if (i <= count && speed(at(i)) <= limit) continue;
    if (i > first && at(i - 1) - at(first) >= shortest)
      spans.push({ start: at(first), end: at(i - 1) });
    first = i + 1;
  }
  return spans;
}
