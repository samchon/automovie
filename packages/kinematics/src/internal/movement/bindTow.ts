import type {
  IAutoMovieCompilerLocated,
  IAutoMovieCompilerRequest,
  IAutoMovieMotionError,
  IAutoMovieMotionOccurrence,
  IAutoMovieResult,
  IAutoMovieMotionMoved as Moved,
} from "@automovie/interface";

import type { IEntityClock } from "./IEntityClock";
import { bindMovement } from "./bindMovement";
import { movementFinding } from "./movementFinding";
import { prepareTow } from "./prepareTow";

export function bindTow(
  request: IAutoMovieCompilerRequest,
  operation: IAutoMovieMotionOccurrence,
  leader: Moved.IBody,
  floor: number | undefined,
  cart: Pick<Vehicle, "model" | "travels"> & { site: string; start?: number; end?: number; name?: string },
): IAutoMovieResult<Moved.IBody, IAutoMovieCompilerLocated<IAutoMovieMotionError>, null> {
  const { model, site, travels, start = leader.start, end = leader.end } = cart;
  const { target, id, scope } = model;
  const occurrence = cart.name === undefined
    ? operation
    : { ...operation, path: [...operation.path, cart.name] };
  const sheet = request.model.product(
    { target, id, scope },
    { type: "runningGear" },
  );
  if (!sheet.success) return { success: false, value: null, errors: sheet.errors.map((
    error,
  ) =>
    movementFinding(occurrence, "model", error.value, error.reason, "parameter", error)) };
  const base = bindMovement(request, occurrence, {
    type: "entity",
    model,
    travels,
    start,
    end,
  });
  if (!base.success) return base;
  if (
    floor === undefined ||
    !base.value.entity ||
    sheet.value?.type !== "towed"
  )
    return { success: false, value: null, errors: [
      movementFinding(occurrence, "model", id, "A tow needs a plane and a rig with towed running gear."),
    ] };
  try {
    return {
      success: true,
      value: prepareTow(
        leader,
        site,
        floor,
        base.value,
        base.value.entity,
        sheet.value,
      ),
    };
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    return {
      success: false,
      value: null,
      errors: [
        movementFinding(
          occurrence,
          cart.name === undefined ? "guide.site" : "site",
          site,
          error.message,
        ),
      ],
    };
  }
}

type Vehicle = Extract<IEntityClock["source"], { type: "vehicle" }>;
