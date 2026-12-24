import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieCompilerRequest,
  IAutoMovieMotionMovementGroup,
  IAutoMovieMotionMovementOutput,
  IAutoMovieMotionOccurrence,
  IAutoMoviePerformanceReader,
} from "@automovie/interface";

import { bindMovement } from "./bindMovement";
import { bindCrowd } from "./crowd/bindCrowd";
import { bindFlock } from "./flock/bindFlock";
import { movementFinding } from "./movementFinding";
import { bindStreet } from "./traffic/bindStreet";

export function bindGroup(
  request: IAutoMovieCompilerRequest,
  occurrence: IAutoMovieMotionOccurrence,
  movement: Context.IData<IAutoMovieMotionMovementGroup>,
  readPerformance?: (
    demand?: IAutoMoviePerformanceReader.IRequest,
  ) => IAutoMoviePerformanceReader | undefined,
): IAutoMovieMotionMovementOutput {
  const { spacing } = movement;
  if (spacing.type === "avoiding")
    return bindCrowd(request, occurrence, spacing, readPerformance);
  if (spacing.type === "driven") return bindStreet(occurrence, spacing);
  if (spacing.type === "steered")
    return bindFlock(occurrence, spacing, (course, start, end) =>
      bindMovement(request, occurrence, { type: "entity", course, start, end }));
  return {
    type: "movement",
    occurrence,
    value: {
      success: false,
      value: null,
      errors: [
        movementFinding(
          occurrence,
          "spacing",
          spacing.type,
          "This group needs a performer schedule or a coupled train binding.",
          "service",
        ),
      ],
    },
  };
}
