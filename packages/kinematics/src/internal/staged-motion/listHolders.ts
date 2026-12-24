import type { IAutoMovieMotionInterval, IAutoMovieStagedBody } from "@automovie/interface";

import { overlaps } from "./overlaps";

/** Stands for the holder of a body that does not exist. */
export const ABSENT: number = -2;

/** Tell for each part of the time in which no holder changes which body holds each one, -1 for none. */
export function listHolders(
  interval: IAutoMovieMotionInterval,
  bodies: readonly Pick<IAutoMovieStagedBody, "exists" | "placements">[],
): readonly { readonly part: IAutoMovieMotionInterval; readonly holders: readonly number[] }[] {
  const cuts: Float64Array = Float64Array.from(new Set([
    interval.start, interval.end,
    ...bodies.flatMap((body) => [...body.exists, ...body.placements.map((one) => one.interval)].flatMap((one) => [one.start, one.end])),
  ])).sort((a, b) => a - b);
  return Array.from({ length: Math.max(1, cuts.length - 1) }, (_, index) => {
    const part: IAutoMovieMotionInterval = { start: cuts[index]!, end: cuts[Math.min(index + 1, cuts.length - 1)]! };
    return {
      part,
      holders: bodies.map(({ exists, placements }) => {
        if (!exists.some((one) => overlaps(one, part))) return ABSENT;
        const placement = placements.find((one) => overlaps(one.interval, part));
        return placement?.type === "held" ? placement.body : -1;
      }),
    };
  });
}
