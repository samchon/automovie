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
 * Only what the declaration lets roll at that second is read from the movement.
 *
 * @param present All active numbers in declaration order, before filtering for a particular side.
 * @param pieces The movement since the touches began, with its rolling.
 */
export function rolledAt(
  { passes, staging, schedule: { seconds }, present }: Pick<ITimed, "passes" | "staging" | "schedule"> & {
    readonly present?: Int32Array;
  },
  pieces: readonly IAutoMovieResolvedPieces[],
  second: number,
  side: AutoMovieCompilerSide,
  place = AutoMovieKinematicsSurfaceRolling.place,
): readonly AutoMovieKinematicsStatementMeasuring.IRolled[] {
  const found: AutoMovieKinematicsStatementMeasuring.IRolled[] = [];
  for (const number of present ?? staging.statements.keys()) {
    const { statement, moments } = staging.statements[number]!;
    // Over a plane that is open both ways a round side slides as it likes.
    if (
      statement.type !== "relation" || statement.meet !== "surfaces" ||
      (statement.hold?.x?.type === "open" && statement.hold.z?.type === "open")
    ) continue;
    const { start, end }: IAutoMovieMotionInterval = statementInterval(
      staging,
      seconds,
      number,
    );
    if (!(start < second && second <= end)) continue;
    const there: IAutoMovieRigidTransform | null = place(
      {
        staging: passes.prepareSurfaces(staging),
        pieces,
        statement: number,
        second,
        side: second >= end ? "left" : side,
      },
    );
    if (there) found.push({
      statement: number,
      at: there,
      slip: [0, 0],
      kept: Array.from(moments, (moment) => ({ moment, slip: [0, 0] })),
    });
  }
  return found;
}
