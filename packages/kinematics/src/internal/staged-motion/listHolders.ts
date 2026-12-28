import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedBody,
} from "@automovie/interface";

import { ABSENT } from "./ABSENT";
import { overlaps } from "./overlaps";

/** Tell for each part of the time in which no holder changes which body holds each one, -1 for none. */
export function listHolders(
  interval: IAutoMovieMotionInterval,
  bodies: readonly Pick<IAutoMovieStagedBody, "exists" | "placements">[],
): readonly { readonly part: IAutoMovieMotionInterval; readonly holders: readonly number[] }[] {
  const cuts: Float64Array = Float64Array.from(new Set([
    interval.start, interval.end,
    ...bodies.flatMap((body) => [...body.exists, ...body.placements.map((one) => one.interval)].flatMap((
      one,
    ) => [one.start, one.end])),
  ])).sort((a, b) => a - b);
  // Both lists run forward in time. Once a span ends before a cut it cannot
  // hold at any later cut, even if a body disappears and returns.
  const present = new Int32Array(bodies.length);
  const placed = new Int32Array(bodies.length);
  return Array.from({ length: Math.max(1, cuts.length - 1) }, (_, index) => {
    const part: IAutoMovieMotionInterval = {
      start: cuts[index]!,
      end: cuts[Math.min(index + 1, cuts.length - 1)]!,
    };
    return {
      part,
      holders: bodies.map(({ exists, placements }, number) => {
        let span = present[number]!;
        while (span < exists.length && exists[span]!.end <= part.start && !overlaps(exists[span]!, part))
          ++span;
        present[number] = span;
        if (span === exists.length || !overlaps(exists[span]!, part)) return ABSENT;
        let index = placed[number]!;
        while (index < placements.length) {
          const interval = placements[index]!.interval;
          if (interval.end > part.start || overlaps(interval, part)) break;
          ++index;
        }
        placed[number] = index;
        const placement = placements[index];
        if (!placement || !overlaps(placement.interval, part)) return -1;
        return placement.type === "held" ? placement.body : -1;
      }),
    };
  });
}
