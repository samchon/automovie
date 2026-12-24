import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieCompilerRequest,
  IAutoMovieMotionMovement,
  IAutoMovieMotionMovementOutput,
  IAutoMovieMotionOccurrence,
  IAutoMoviePerformanceReader,
} from "@automovie/interface";

import { bindGarment } from "./garment/bindGarment";
import { movementFinding } from "./movementFinding";
import { prepareCapsuleExchange } from "./prepareCapsuleExchange";
import { prepareFollowedCloth } from "./prepareFollowedCloth";

/**
 * Resolve a cloth movement in the scope of its declaring program.
 *
 * @param complete The whole performance, where the supplied one holds only what the
 * movement reads. A worked garment is shown in it.
 */
export function bindCloth(
  request: IAutoMovieCompilerRequest,
  occurrence: IAutoMovieMotionOccurrence,
  movement: Extract<Context.IData<IAutoMovieMotionMovement>, {
    type: "rigid" | "clothFollow" | "clothClosure" | "clothDressing";
  }>,
  performance?: IAutoMoviePerformanceReader,
  complete?: () => IAutoMoviePerformanceReader | undefined,
): IAutoMovieMotionMovementOutput {
  function unavailable(
    axis: string,
    value: string,
    reason: string,
  ): IAutoMovieMotionMovementOutput {
    return {
      type: "movement",
      occurrence,
      value: {
        success: false,
        value: null,
        errors: [movementFinding(occurrence, axis, value, reason, "service")],
      },
    };
  }
  switch (movement.type) {
    case "rigid":
      break;
    case "clothFollow":
      if (performance) return { type: "movement", occurrence,
        value: prepareFollowedCloth(request.model, occurrence, movement, performance) };
      return unavailable(
        "wearer",
        movement.wearer,
        "Bind the cloth as a performance prop to supply its wearer's timed poses.",
      );
    case "clothDressing":
    case "clothClosure":
      if (performance) return { type: "movement", occurrence,
        value: bindGarment(request.model, occurrence, movement, performance, complete) };
      return unavailable(
        "performance",
        movement.type,
        "Supply a performance containing the garment's material history and posed participants.",
      );
  }
  const model = movement.bodies[0]?.model;
  if (!model)
    return unavailable("bodies.0.model", "capsule", "The exchange needs a capsule model.");
  const { id, target, scope } = model;
  const result = request.model.product(
    { id, target, scope },
    { type: "entity" },
  );
  if (result.success && !result.value)
    return unavailable("bodies.0.model", id, "The placed model has no rig for the capsule.");
  return {
    type: "movement",
    occurrence,
    value: result.success
      ? prepareCapsuleExchange(occurrence, movement, result.value!)
      : {
          success: false,
          value: null,
          errors: result.errors.map((cause) =>
            movementFinding(
              occurrence,
              "bodies.0.model",
              cause.value,
              cause.reason,
              "parameter",
              cause,
            ),
          ),
        },
  };
}
