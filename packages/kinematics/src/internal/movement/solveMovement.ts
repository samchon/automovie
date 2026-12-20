import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieCompilerRequest,
  IAutoMovieEntity,
  IAutoMovieMotionMovement,
  IAutoMovieMotionMovementOutput,
  IAutoMovieMotionOccurrence,
} from "@automovie/interface";

import { bindEntity } from "./bindEntity";
import { prepareEntityClock } from "./prepareEntityClock";

export function solveMovement(
  request: IAutoMovieCompilerRequest,
  occurrence: IAutoMovieMotionOccurrence,
  movement: Context.IData<IAutoMovieMotionMovement>,
): IAutoMovieMotionMovementOutput {
  function refuse(axis: string, reason: string): IAutoMovieMotionMovementOutput {
    return { type: "movement", occurrence, value: { success: false, value: null, errors: [{
      domain: "motion", kind: "parameter", severity: "error", path: "", segments: [axis],
      performer: "", act: occurrence.root, instance: 1, axis, value: movement.type, feasible: null,
      expected: "a supported movement on an admitted rig", reason, fix: "Check the model, drives and intervals.",
      sources: [], iterations: occurrence.iterations,
    }] } };
  }
  if (movement.type !== "entity") return refuse("movement", "No retained solution for this movement law.");
  const clock = prepareEntityClock(movement);
  if (!clock) return refuse("travels", "Unable to realize the requested joint schedule and course.");
  let entity: IAutoMovieEntity | null = null;
  if (movement.model) {
    const { id, target, scope } = movement.model;
    const model = request.model.product({ id, target, scope }, { type: "entity" });
    if (!model.success) return refuse("model", model.errors[0]!.reason);
    entity = model.value;
  }
  const body = bindEntity(clock, entity);
  if (!body) return refuse("travels", "A drive is outside the rig domain or its path is invalid.");
  return { type: "movement", occurrence, value: { success: true, value: { bodies: [body] } } };
}
