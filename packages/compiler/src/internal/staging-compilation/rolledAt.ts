import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
} from "@automovie/interface";
import {
  AutoMovieKinematicsSurfaceRolling,
  type AutoMovieKinematicsStatementMeasuring,
} from "@automovie/kinematics";

import type { ITimed } from "./ITimed";
import { statementInterval } from "./statementInterval";

/**
 * Give the place of each round side at a second, from which a pose of that second goes on.
 *
 * The slip that has come together until then is not among it. It belongs to the seconds before,
 * and a pose that won it back would pull its body sideways. So what is kept from an earlier
 * moment is kept from here on too. Whoever judges the movement reads the whole slip from the
 * movement itself.
 *
 * @param pieces The movement since the touches began, with its rolling.
 */
export function rolledAt(
  { staging, schedule: { seconds } }: Pick<ITimed, "staging" | "schedule">,
  pieces: readonly IAutoMovieResolvedPieces[],
  second: number,
  side: AutoMovieCompilerSide,
): readonly AutoMovieKinematicsStatementMeasuring.IRolled[] {
  return staging.statements.flatMap(
    (
      { statement, moments },
      number,
    ): readonly AutoMovieKinematicsStatementMeasuring.IRolled[] => {
      const { start, end }: IAutoMovieMotionInterval = statementInterval(
        staging,
        seconds,
        number,
      );
      if (
        statement.type !== "relation" || statement.meet !== "surfaces" || !(start < second && second <= end)
      )
        return [];
      const { value: rolling } = AutoMovieKinematicsSurfaceRolling.read({
        staging,
        statement: number,
        stated: [],
      });
      if (rolling === null) return [];
      const { value: places } = AutoMovieKinematicsSurfaceRolling.follow({
        staging,
        seconds,
        pieces,
        statement: number,
        at: Float64Array.of(second),
        side,
      });
      const there: AutoMovieKinematicsStatementMeasuring.IRolled | null | undefined = places?.[0];
      return there
        ? [
            {
              ...there,
              slip: [0, 0],
              kept: Array.from(moments, (moment) => ({ moment, slip: [0, 0] })),
            },
          ]
        : [];
    },
  );
}
