import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieShotPath,
} from "@automovie/interface";

import { railTrack } from "./railTrack";

/**
 * Bound the metres that a place on a rail travels over a span of film seconds,
 * without its jumps.
 *
 * Between two keys no easing turns back, so the way is the difference of both
 * distances, also where the slope of the easing has no bound. A curved rail is
 * measured by its chords, and each end may stand off its chord.
 *
 * @param origin Film second at which the shot clock reads zero.
 * @returns Null when the keys are degenerate. The reader gives Infinity where the
 *   rail gives no place.
 */
export function railWay(
  input: IAutoMovieCompilerQueryContext.IData<IAutoMovieShotPath>,
  origin: number,
): { readonly times: readonly number[]; readonly way: (
  from: number,
  to: number,
) => number
} | null {
  const track: ReturnType<typeof railTrack> = railTrack(input, origin);
  if (!track) return null;
  const { times, distance } = track;
  // Omitted, the greatest deviation of a chord is a millimetre. A straight rail is its own chord.
  const slack: number = input.path.join === "straight"
    ? 0
    : 2 * (input.path.deviation ?? 1e-3);
  return {
    times,
    way: (from, to): number => {
      const ends: readonly number[] = [
        from,
        ...times.filter((time): boolean => time > from && time < to),
        to,
      ];
      let way: number = 0;
      for (let i: number = 1; i < ends.length; ++i) {
        const start: number | null = distance(ends[i - 1]!);
        const end: number | null = distance(ends[i]!, "left");
        if (start === null || end === null) return Infinity;
        if (start !== end) way += Math.abs(end - start) + slack;
      }
      return way;
    },
  };
}
