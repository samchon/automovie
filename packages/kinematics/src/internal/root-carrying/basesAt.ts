import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { statementInterval } from "../schedule-setting/statementInterval";

/** Numbers of the bases that hold at a second, with both ends of each. */
export function basesAt(
  staging: IAutoMovieResolvedStaging,
  seconds: Float64Array,
  second: number,
): readonly number[] {
  return staging.statements.flatMap(
    ({ statement }, number): readonly number[] => {
      if (statement.type !== "base") return [];
      const { start, end }: IAutoMovieMotionInterval = statementInterval(
        staging,
        seconds,
        number,
      );
      return start <= second && second <= end ? [number] : [];
    },
  );
}
