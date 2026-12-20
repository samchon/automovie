import type {
  IAutoMovieCompilerLocated,
  IAutoMovieCompilerQueryContext as Context,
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
  _readPerformance?: (demand?: Reader.IRequest) => Reader | undefined,
): IAutoMovieMotionMovementOutput {
  const errors: IAutoMovieCompilerLocated<IAutoMovieMotionError>[] = [];
  const { id, target, scope } = movement.model;
  const model = request.model.product({ id, target, scope }, { type: "entity" });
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
  if (!clock)
    errors.push(movementFinding(occurrence, "keys", movement.type, "Posture intervals and keys must advance in film time."));
  for (const axis of ["breath", "twitches"] as const)
    if (axis === "breath" ? movement.breath !== undefined : movement[axis]?.length)
      errors.push(movementFinding(occurrence, axis, movement[axis], "This standing overlay is unavailable.", "service"));
  if (!errors.length && clock && model.success && model.value && ground.type === "plane" && route !== null) {
    let withers: number | undefined;
    if (clock.keys.some((key) => key.heading)) {
      const dimensions = request.model.product({ id, target, scope }, { type: "dimensions" });
      if (!dimensions.success) return { type: "movement", occurrence, value: { success: false, value: null,
        errors: dimensions.errors.map((error) => movementFinding(occurrence, "model", error.value, error.reason, "parameter", error)) } };
      withers = dimensions.value.withersHeight;
    }
    try {
      const body = prepareStandingBody(structuredClone(model.value), { ...clock, table: movement.table, attention: movement.attention },
        ground.height, route, withers);
      if (body) return { type: "movement", occurrence, value: { success: true, value: { bodies: [body] } } };
      errors.push(movementFinding(occurrence, "keys", id, "The rig cannot realize these standing contacts or turns.", "service"));
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      errors.push(movementFinding(occurrence, "keys", id, error.message));
    }
  }
  return { type: "movement", occurrence, value: { success: false, value: null, errors } };
}
