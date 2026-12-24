import type { IAutoMovieMotionInterval, IAutoMovieResolvedStaging } from "@automovie/interface";

import { statementInterval } from "./statementInterval";

/**
 * Numbers of the relations and wishes that hold at a second.
 *
 * Both ends of an interval belong to it. So a pose where one statement ends and the next
 * one begins serves both, and nothing jumps there. A base is no wish and a condition is
 * only judged, so neither is listed.
 */
export function activeAt(staging: IAutoMovieResolvedStaging, seconds: Float64Array, second: number): Int32Array {
  return Int32Array.from(
    staging.statements.flatMap(({ statement }, number): readonly number[] => {
      if (statement.type !== "relation" && statement.type !== "goal" && statement.type !== "path") return [];
      const { start, end }: IAutoMovieMotionInterval = statementInterval(staging, seconds, number);
      return start <= second && second <= end ? [number] : [];
    }),
  );
}
