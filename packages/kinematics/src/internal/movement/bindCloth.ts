import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieCompilerRequest,
  IAutoMovieMotionMovement,
  IAutoMovieMotionMovementOutput,
  IAutoMovieMotionOccurrence,
} from "@automovie/interface";

import { movementFinding } from "./movementFinding";
import { prepareCapsuleExchange } from "./prepareCapsuleExchange";

/** Resolve a cloth movement in the scope of its declaring program. */
export function bindCloth(
  request: IAutoMovieCompilerRequest,
  occurrence: IAutoMovieMotionOccurrence,
  movement: Extract<Context.IData<IAutoMovieMotionMovement>, {
    type: "rigid" | "clothFollow" | "clothClosure" | "clothDressing";
  }>,
): IAutoMovieMotionMovementOutput {
  function unavailable(axis: string, value: string, reason: string): IAutoMovieMotionMovementOutput {
    return { type: "movement", occurrence, value: { success: false, value: null,
      errors: [movementFinding(occurrence, axis, value, reason, "service")] } };
  }
  switch (movement.type) {
    case "rigid":
      break;
    case "clothFollow":
      return unavailable("wearer", movement.wearer,
        "Bind the cloth as a performance prop to supply its wearer's timed poses.");
    case "clothDressing":
      return unavailable("item", movement.item,
        "Cuff passage needs a timed cloth history and limb trajectories at the openings.");
    case "clothClosure":
      return unavailable("garment", movement.garment,
        "Closure strokes need the displayed panel positions and the performer's hand contacts.");
  }
  const model = movement.bodies[0]?.model;
  if (!model) return unavailable("bodies.0.model", "capsule", "The exchange needs a capsule model.");
  const { id, target, scope } = model;
  const result = request.model.product({ id, target, scope }, { type: "entity" });
  return { type: "movement", occurrence, value: result.success
    ? prepareCapsuleExchange(occurrence, movement, result.value)
    : { success: false, value: null, errors: result.errors.map((cause) =>
      movementFinding(occurrence, "bodies.0.model", cause.value, cause.reason, "parameter", cause)) } };
}
