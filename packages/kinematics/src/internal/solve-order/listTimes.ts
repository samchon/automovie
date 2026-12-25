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
  return statements.map((one) => statementInterval(one, schedule));
}
