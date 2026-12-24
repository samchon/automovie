import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { statementInterval } from "./statementInterval";

/**
 * List the seconds at which a statement states a target, rising: both ends of the time in
 * which it counts and every other moment that it names.
 */
export function targetSeconds(
  { schedule }: Pick<AutoMovieKinematicsBaseChecking.IProps, "schedule">,
  one: IAutoMovieResolvedStatement,
): readonly number[] {
  const interval: IAutoMovieMotionInterval | null = statementInterval(
    one,
    schedule,
  );
  if (interval === null) return [];
  const { start, end } = interval;
  const inner: number[] = Array.from(one.moments, (moment: number): number => schedule.seconds[moment]!).filter(
    (second: number): boolean => second > start && second < end,
  );
  return [...new Set([start, ...inner, end])].sort(
    (a: number, b: number): number => a - b,
  );
}
