import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import { statementInterval } from "../schedule-setting/statementInterval";

/**
 * Numbers of the bases that hold at a second or held before it.
 *
 * What one of them stated has a value ever since: behind the base it stays where it came to rest.
 */
export function basesUntil(
  staging: IAutoMovieResolvedStaging,
  seconds: Float64Array,
  second: number,
): readonly number[] {
  return staging.statements.flatMap(
    ({ statement }, number): readonly number[] =>
      statement.type === "base" && statementInterval(staging, seconds, number).start <= second
        ? [number]
        : [],
  );
}
