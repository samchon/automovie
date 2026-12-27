import type { IAutoMovieMotionInterval } from "@automovie/interface";

/** Both ends of a time with the bends between them, rising and each once. */
export function secondsWithin(
  { start, end }: IAutoMovieMotionInterval,
  bends: Iterable<number>,
): readonly number[] {
  const seconds: Set<number> = new Set([start, end]);
  for (const second of bends)
    if (start < second && second < end) seconds.add(second);
  return Array.from(seconds).sort((a, b) => a - b);
}
