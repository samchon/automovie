import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { pushedBodies } from "./pushedBodies";
import { statementInterval } from "./statementInterval";

/**
 * List the seconds in which something from outside pushes one of some bodies, in order of
 * their begin.
 *
 * A push at one moment takes no time. What it does to the speeds stands in the movement.
 */
export function pushedIntervals(
  { staging, schedule }: Pick<AutoMovieKinematicsBaseChecking.IProps, "staging" | "schedule">,
  bodies: Int32Array,
): readonly IAutoMovieMotionInterval[] {
  const wanted: Set<number> = new Set(bodies);
  const intervals: IAutoMovieMotionInterval[] = [];
  const { statements } = staging;
  for (let i: number = 0; i < statements.length; ++i) {
    const one: IAutoMovieResolvedStatement = statements[i]!;
    if (one.statement.type !== "influence") continue;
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
  return intervals.sort((a: IAutoMovieMotionInterval, b: IAutoMovieMotionInterval): number => a.start - b.start);
}
