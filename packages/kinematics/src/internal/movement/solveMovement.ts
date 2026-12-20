import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieCompilerRequest,
  IAutoMovieMotionMovement,
  IAutoMovieMotionMovementOutput,
  IAutoMovieMotionOccurrence,
} from "@automovie/interface";

import { bindMovement } from "./bindMovement";
import { bindTrain } from "./bindTrain";
import { movementFinding } from "./movementFinding";

export function solveMovement(
  request: IAutoMovieCompilerRequest,
  occurrence: IAutoMovieMotionOccurrence,
  movement: Context.IData<IAutoMovieMotionMovement>,
): IAutoMovieMotionMovementOutput {
  if (movement.type === "group" && movement.spacing.type === "coupled")
    return bindTrain(request, occurrence, movement.spacing);
  if (movement.type !== "entity" && movement.type !== "vehicle" &&
      movement.type !== "legged" && movement.type !== "footfalls")
    return { type: "movement", occurrence, value: { success: false, value: null,
      errors: [movementFinding(occurrence, "movement", movement.type, "Unsupported movement law.", "service")] } };
  const result = bindMovement(request, occurrence, movement);
  return { type: "movement", occurrence, value: result.success
    ? { success: true, value: { bodies: [result.value] } } : result };
}
