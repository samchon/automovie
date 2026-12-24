import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieCompilerRequest,
  IAutoMovieMotionMovementHitch,
  IAutoMovieMotionMovementLine,
  IAutoMovieMotionMovementOutput,
  IAutoMovieMotionOccurrence,
  IAutoMoviePerformanceReader,
} from "@automovie/interface";

import { movementFinding } from "./movementFinding";
import { prepareLine } from "./prepareLine";

/** A cord has a display path and no independent rigid bodies. */
export function bindLine(
  _request: IAutoMovieCompilerRequest,
  occurrence: IAutoMovieMotionOccurrence,
  movement: Context.IData<IAutoMovieMotionMovementLine | IAutoMovieMotionMovementHitch>,
  performance?: IAutoMoviePerformanceReader,
): IAutoMovieMotionMovementOutput {
  const line = prepareLine(movement, performance);
  return {
    type: "movement",
    occurrence,
    value: line
      ? { success: true, value: { bodies: [], line } }
      : {
          success: false,
          value: null,
          errors: [
            movementFinding(
              occurrence,
              movement.type,
              movement.id,
              "Use reachable world or placed guides, enough cord and ordered halter hitch passes.",
            ),
          ],
        },
  };
}
