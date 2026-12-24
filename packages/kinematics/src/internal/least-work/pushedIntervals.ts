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
  return staging.statements
    .filter((one: IAutoMovieResolvedStatement): boolean => pushedBodies(one).some((
      body: number,
    ): boolean => bodies.includes(body)))
    .map((one: IAutoMovieResolvedStatement): IAutoMovieMotionInterval | null => statementInterval(one, schedule))
    .filter((
      one: IAutoMovieMotionInterval | null,
    ): one is IAutoMovieMotionInterval => one !== null && one.start < one.end)
    .sort((a: IAutoMovieMotionInterval, b: IAutoMovieMotionInterval): number => a.start - b.start);
}
