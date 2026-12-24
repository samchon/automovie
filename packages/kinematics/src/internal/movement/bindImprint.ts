import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieCompilerRequest,
  IAutoMovieMotionImprint,
  IAutoMovieMotionMovementOutput,
  IAutoMovieMotionOccurrence,
  IAutoMoviePerformanceReader,
} from "@automovie/interface";

import { prepareImprint } from "./prepareImprint";
import { solveMovement } from "./solveMovement";

/** Use the prepared source's own stance times, wheel frames and clock. */
export function bindImprint(
  request: IAutoMovieCompilerRequest,
  occurrence: IAutoMovieMotionOccurrence,
  displacement: Context.IData<IAutoMovieMotionImprint>,
  readPerformance?: (
    demand?: IAutoMoviePerformanceReader.IRequest,
  ) => IAutoMoviePerformanceReader | undefined,
): IAutoMovieMotionMovementOutput {
  const source = solveMovement(
    request,
    {
      ...occurrence,
      path: [...occurrence.path, "displacement", "source"],
    },
    displacement.source,
    readPerformance,
  ).value;
  if (!source.success) return { type: "movement", occurrence, value: source };
  const field = prepareImprint(occurrence, displacement, source.value);
  return {
    type: "movement",
    occurrence,
    value: { ...field, warnings: source.warnings },
  };
}
