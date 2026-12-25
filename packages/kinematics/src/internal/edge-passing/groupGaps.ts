import type { IAutoMovieMotionInterval } from "@automovie/interface";

import { overlapInTime } from "../schedule-setting/overlapInTime";
import type { IKeptGap } from "./IKeptGap";

/** Put the pairs together for which one body leaves its way in times that overlap. */
export function groupGaps(gaps: readonly IKeptGap[]): readonly IGapGroup[] {
  let groups: readonly IGapGroup[] = [];
  for (const gap of gaps)
    for (
      const body of
      gap.yields === -1 ? new Set([gap.a.body, gap.b.body]) : [gap.yields]
    ) {
      const isBeside = (one: IGapGroup): boolean => one.body === body &&
        overlapInTime(one.interval, gap.interval);
      const near: readonly IGapGroup[] = [
        ...groups.filter(isBeside),
        { body, interval: gap.interval, gaps: [gap] },
      ];
      groups = [
        ...groups.filter((one) => !isBeside(one)),
        {
          body,
          interval: { start: Math.min(...near.map(({ interval }) => interval.start)), end: Math.max(...near.map((
            { interval },
          ) => interval.end)) },
          gaps: near.flatMap((one) => one.gaps),
        },
      ];
    }
  return groups;
}

/** Pairs that one body gets past by one way. */
interface IGapGroup {
  /** Number of the body. */
  readonly body: number;

  /** Seconds in which it may leave its way. */
  readonly interval: IAutoMovieMotionInterval;

  /** The pairs. */
  readonly gaps: readonly IKeptGap[];
}
