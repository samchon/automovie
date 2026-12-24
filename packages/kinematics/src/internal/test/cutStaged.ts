import type { IAutoMovieResolvedSchedule, IAutoMovieResolvedStaging } from "@automovie/interface";

import { AutoMovieKinematicsPhaseCut } from "../../services/AutoMovieKinematicsPhaseCut";
import { acceptStaged } from "./acceptStaged";

/**
 * Phases of a staging that ends at one last second.
 *
 * Its open moments lie evenly in the order of their numbers, and each only as far from there
 * as the bounds between it and the moments before it in that order ask.
 */
export function cutStaged(staging: IAutoMovieResolvedStaging, last: number): IAutoMovieResolvedSchedule {
  const { moments, durations } = staging;
  const seconds: Float64Array = Float64Array.from(moments, ({ second }, index) => (index === 0 ? 0 : (second ?? (index === 1 ? last : Number.NaN))));
  const open: readonly number[] = [...seconds.keys()].filter((moment) => Number.isNaN(seconds[moment]!));
  open.forEach((moment, index) => {
    // The first and the last second of each moment that the settled ones allow.
    const [first, final] = [0, last].map((border) => seconds.map((second) => (Number.isNaN(second) ? border : second))) as [Float64Array, Float64Array];
    for (let round = 0; round < moments.length; round += 1)
      for (const { from, to, least, most } of durations) {
        if (Number.isNaN(seconds[to]!)) {
          first[to] = Math.max(first[to]!, first[from]! + least);
          final[to] = Math.min(final[to]!, final[from]! + most);
        }
        if (Number.isNaN(seconds[from]!)) {
          first[from] = Math.max(first[from]!, first[to]! - most);
          final[from] = Math.min(final[from]!, final[to]! - least);
        }
      }
    seconds[moment] = Math.max(first[moment]!, Math.min(final[moment]!, (last * (index + 1)) / (open.length + 1)));
  });
  return acceptStaged(AutoMovieKinematicsPhaseCut.cut({ staging, seconds, missed: [] }));
}
