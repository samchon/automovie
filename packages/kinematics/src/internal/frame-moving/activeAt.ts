import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { prepareKeyed } from "../joint-keeping/prepareKeyed";
import { statementInterval } from "../schedule-setting/statementInterval";

/**
 * Numbers of the relations, couplings and wishes that hold at a second.
 *
 * Both ends of an interval belong to it. So a pose where one statement ends and the next
 * one begins serves both, and nothing jumps there. A row of keys is listed where it wants a
 * value and not where its pace alone leads. A base is no wish and a condition is only
 * judged, so neither is listed.
 */
export function activeAt(
  staging: IAutoMovieResolvedStaging,
  seconds: Float64Array,
  second: number,
): Int32Array {
  return Int32Array.from(
    staging.statements.flatMap((resolved, number): readonly number[] => {
      const { statement } = resolved;
      if (statement.type === "keys")
        return prepareKeyed(resolved, seconds).has(second) ? [number] : [];
      if (
        statement.type !== "relation" && statement.type !== "coupling" && statement.type !== "goal" && statement.type !== "path"
      )
        return [];
      const { start, end }: IAutoMovieMotionInterval = statementInterval(
        staging,
        seconds,
        number,
      );
      return start <= second && second <= end ? [number] : [];
    }),
  );
}
