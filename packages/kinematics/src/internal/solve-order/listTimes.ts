import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { statementInterval } from "../least-work/statementInterval";

/**
 * List when each statement counts, `null` for one that does not happen.
 *
 * In a staging that is one still pose everything counts at its only second.
 */
export function listTimes(
  { statements }: IAutoMovieResolvedStaging,
  schedule: IAutoMovieResolvedSchedule,
): readonly (IAutoMovieMotionInterval | null)[] {
  const { seconds } = schedule;
  const [begin, end] = [seconds[0]!, seconds[1]!];
  return statements.map((one): IAutoMovieMotionInterval | null => {
    const isStill: boolean = begin === end && seconds[one.from] === begin && one.cuts.every((
      cut: number,
    ): boolean => (seconds[cut]! <= begin) === false);
    return isStill ? { start: begin, end } : statementInterval(one, schedule);
  });
}
