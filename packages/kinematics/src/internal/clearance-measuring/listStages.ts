import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";

/** List the pairs of links that count over a time, one entry for each part of it with the same gaps. */
export function listStages(
  times: readonly IAutoMovieMotionInterval[],
  pairsAt: (
    index: number,
  ) => readonly AutoMovieKinematicsClearanceMeasuring.IStagePair[],
  { start, end }: IAutoMovieMotionInterval,
): readonly AutoMovieKinematicsClearanceMeasuring.IStage[] {
  if (start >= end) return [];
  let low: number = 0;
  let high: number = times.length;
  while (low < high) {
    const middle: number = (low + high) >>> 1;
    if (times[middle]!.end <= start) low = middle + 1;
    else high = middle;
  }
  const stages: AutoMovieKinematicsClearanceMeasuring.IStage[] = [];
  for (let i: number = low; i < times.length && times[i]!.start < end; ++i)
    stages.push({
      until: Math.min(times[i]!.end, end),
      pairs: pairsAt(i).map(
        (
          one: AutoMovieKinematicsClearanceMeasuring.IStagePair,
        ): AutoMovieKinematicsClearanceMeasuring.IStagePair =>
          ({ ...one, pair: { ...one.pair } }),
      ),
    });
  return stages;
}
