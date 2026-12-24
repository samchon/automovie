import type { IAutoMovieMotionInterval } from "@automovie/interface";

/** Both ends of a time with the bends between them, rising and each once. */
export function secondsWithin(
  { start, end }: IAutoMovieMotionInterval,
  bends: Iterable<number>,
): readonly number[] {
  return Array.from(new Set([start, ...[...bends].filter((second) => start < second && second < end), end])).sort(
    (a, b) => a - b,
  );
}
