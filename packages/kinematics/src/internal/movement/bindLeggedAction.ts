import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieCompilerLocated,
  IAutoMovieCompilerRequest,
  IAutoMovieMotionError,
  IAutoMovieMotionMovementLeggedAct,
  IAutoMovieMotionMovementLeggedPose,
  IAutoMovieMotionMovementLeggedSpans,
  IAutoMovieMotionMovementOutput,
  IAutoMovieMotionOccurrence,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { movementFinding } from "./movementFinding";
import { prepareLeggedKeys } from "./prepareLeggedKeys";
import { prepareRoute } from "./prepareRoute";
import { prepareStandingBody } from "./prepareStandingBody";

export function bindLeggedAction(
  request: IAutoMovieCompilerRequest,
  occurrence: IAutoMovieMotionOccurrence,
  movement: Context.IData<IAutoMovieMotionMovementLeggedAct | IAutoMovieMotionMovementLeggedPose |
    IAutoMovieMotionMovementLeggedSpans>,
  readPerformance?: (demand?: Reader.IRequest) => Reader | undefined,
): IAutoMovieMotionMovementOutput {
  const errors: IAutoMovieCompilerLocated<IAutoMovieMotionError>[] = [];
  const { id, target, scope } = movement.model;
  const model = request.model.product(
    { id, target, scope },
    { type: "entity" },
  );
  if (!model.success) for (const error of model.errors)
    errors.push(movementFinding(occurrence, "model", error.value, error.reason, "parameter", error));
  if (model.success && !model.value)
    errors.push(movementFinding(occurrence, "model", id, "A posture requires an articulated model."));
  const { ground, trajectory } = movement;
  if (ground.type !== "plane" || !Number.isFinite(ground.height))
    errors.push(movementFinding(occurrence, "ground", ground.type, "Standing support needs a finite plane."));
  const route = trajectory ? prepareRoute(trajectory) : undefined;
  if (route === null)
    errors.push(movementFinding(occurrence, "trajectory", trajectory, "Unsupported moving support.", "service"));
  const clock = prepareLeggedKeys(movement, route?.end);
  if (!clock) {
    const bad = movement.type === "leggedPose" ? movement.keys.findIndex((
      { time },
      i,
      keys,
    ) =>
      !Number.isFinite(time) || (i > 0 && time <= keys[i - 1]!.time)) : -1;
    if (movement.type === "leggedPose" && bad >= 0) {
      const path = "keys[" + bad + "].time";
      errors.push({ ...movementFinding(occurrence, path, movement.keys[bad]!.time,
        "Posture keys must advance in film time."), path, act: "pose", location: { act: "pose" },
        segments: [...occurrence.path, "keys", bad, "time"],
        fix: "Order the posture keys by strictly increasing film seconds." });
    } else errors.push(movementFinding(occurrence, "keys", movement.type, "Posture intervals and keys must advance in film time."));
  }
  if (
    !errors.length &&
    clock &&
    model.success &&
    model.value &&
    ground.type === "plane" &&
    route !== null
  ) {
    let withers: number | undefined;
    if (clock.keys.some((key) => key.heading)) {
      const dimensions = request.model.product(
        { id, target, scope },
        { type: "dimensions" },
      );
      if (!dimensions.success) return { type: "movement", occurrence, value: { success: false, value: null,
        errors: dimensions.errors.map((error) => movementFinding(occurrence, "model", error.value, error.reason, "parameter", error)) } };
      withers = dimensions.value.withersHeight;
    }
    try {
      const body = prepareStandingBody(
        structuredClone(model.value),
        {
          ...clock,
          table: movement.table,
          attention: movement.attention,
          breath: movement.breath,
          twitches: movement.twitches,
        },
        ground.height,
        route,
        withers,
        readPerformance,
      );
      if (body)
        return { type: "movement", occurrence, value: { success: true, value: { bodies: [body] } } };
      errors.push(
        movementFinding(
          occurrence,
          "keys",
          id,
          "The rig cannot realize these standing contacts or turns.",
          "service",
        ),
      );
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      errors.push(movementFinding(occurrence, "keys", id, error.message));
    }
  }
  return {
    type: "movement",
    occurrence,
    value: { success: false, value: null, errors },
  };
}
