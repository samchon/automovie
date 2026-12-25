import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import { AutoMovieKinematicsSurfaceRolling } from "../../services/AutoMovieKinematicsSurfaceRolling";
import type { ITimed } from "../leg-solving/ITimed";
import { statementInterval } from "../schedule-setting/statementInterval";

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
  { passes, staging: resolved, schedule: { seconds } }: Pick<ITimed, "passes" | "staging" | "schedule">,
  pieces: readonly IAutoMovieResolvedPieces[],
  second: number,
  side: AutoMovieCompilerSide,
): readonly AutoMovieKinematicsStatementMeasuring.IRolled[] {
  const staging: ITimed["staging"] = passes.prepareSurfaces(resolved);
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
      const there: IAutoMovieRigidTransform | null =
        AutoMovieKinematicsSurfaceRolling.place({
          staging,
          pieces,
          statement: number,
          second,
          side: second >= end ? "left" : side,
        });
      return there
        ? [
            {
              statement: number,
              at: there,
              slip: [0, 0],
              kept: Array.from(moments, (moment) => ({ moment, slip: [0, 0] })),
            },
          ]
        : [];
    },
  );
}
