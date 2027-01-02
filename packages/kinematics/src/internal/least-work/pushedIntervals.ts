import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { IInfluenceScan } from "./IInfluenceScan";
import { pushedBodies } from "./pushedBodies";
import { statementInterval } from "./statementInterval";

/**
 * List the seconds in which something from outside pushes one of some bodies, in order of
 * their begin.
 *
 * A push at one moment takes no time. What it does to the speeds stands in the movement.
 *
 * @param influences Shared only by groups of one support reading.
 */
export function pushedIntervals(
  { staging, schedule }: Pick<AutoMovieKinematicsBaseChecking.IProps, "staging" | "schedule">,
  bodies: Int32Array,
  influences: IInfluenceScan = { absent: false },
): readonly IAutoMovieMotionInterval[] {
  if (influences.absent) return [];
  const wanted: Set<number> = new Set(bodies);
  const intervals: IAutoMovieMotionInterval[] = [];
  const { statements } = staging;
  let found: boolean = false;
  for (let i: number = 0; i < statements.length; ++i) {
    const one: IAutoMovieResolvedStatement = statements[i]!;
    if (one.statement.type !== "influence") continue;
    found = true;
    const pushed: readonly number[] = pushedBodies(one);
    let hits: boolean = false;
    for (let j: number = 0; j < pushed.length; ++j) {
      if (wanted.has(pushed[j]!)) {
        hits = true;
        break;
      }
    }
    if (!hits) continue;
    const interval: IAutoMovieMotionInterval | null = statementInterval(one, schedule);
    if (interval !== null && interval.start < interval.end) intervals.push(interval);
  }
  // An influence that missed these bodies may still push the next group.
  if (!found) {
    influences.absent = true;
    return intervals;
  }
  return intervals.sort((a: IAutoMovieMotionInterval, b: IAutoMovieMotionInterval): number => a.start - b.start);
}
