import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { ISampledPair } from "./ISampledPair";

/**
 * Find the times in which a pair was read nearer than a distance.
 *
 * Each one reaches from the last reading before it to the first one behind it, because the
 * distance was passed somewhere between.
 */
export function spansBelow(
  { distances, seconds }: ISampledPair,
  limit: number,
): readonly ISpan[] {
  const spans: ISpan[] = [];
  for (let index: number = 0; index < seconds.length; ++index) {
    if (distances[index]! >= limit) continue;
    const startsBelow: boolean = index === 0;
    const start: number = seconds[Math.max(index - 1, 0)]!;
    let worst: number = index;
    for (; index < seconds.length && distances[index]! < limit; ++index)
      if (
        distances[index]! < distances[worst]! ||
        // A flat minimum at the final pose cannot be avoided by an interior detour.
        (index === seconds.length - 1 && distances[index] === distances[worst])
      ) worst = index;
    const end: number = seconds[Math.min(index, seconds.length - 1)]!;
    spans.push({
      interval: { start, end },
      startsBelow,
      endsBelow: index === seconds.length,
      least: distances[worst]!,
      worst: seconds[worst]!,
    });
  }
  return spans;
}

/** One time in which a pair is too near. */
interface ISpan {
  readonly interval: IAutoMovieMotionInterval;

  /** Whether the first and last observations themselves are below the limit. */
  readonly startsBelow: boolean;
  readonly endsBelow: boolean;

  /** Least distance that was read, metres. */
  readonly least: number;

  /** Its second. */
  readonly worst: number;
}
