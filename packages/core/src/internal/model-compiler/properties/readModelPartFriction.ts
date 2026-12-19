import type {
  AutoMovieModelMaterial,
  IAutoMovieArchetypeError,
  IAutoMovieCompiledModel,
  IAutoMovieModelFriction,
  IAutoMovieResult,
} from "@automovie/interface";

import { createModelError } from "../createModelError";
import { MODEL_FRICTION } from "./MODEL_FRICTION";
import { readModelFriction } from "./readModelFriction";

/** The measured friction of a part's declared surface against a material. */
export function readModelPartFriction(
  model: IAutoMovieCompiledModel,
  part: string,
  against: AutoMovieModelMaterial,
): IAutoMovieResult<IAutoMovieModelFriction, IAutoMovieArchetypeError, null> {
  const material: AutoMovieModelMaterial | undefined = model.surfaces[part];
  if (material === undefined)
    return refuse({
      kind: "parameter",
      archetype: model.archetype,
      axis: "surface",
      value: part,
      feasible: { kind: "alternatives", values: Object.keys(model.surfaces) },
      reason: `${model.name} declares no surface for its part "${part}"`,
      fix: "name a part whose surface the producer declares",
    });
  const pair: IAutoMovieModelFriction | null = readModelFriction(
    material,
    against,
  );
  return pair !== null
    ? { success: true, value: pair }
    : refuse({
        kind: "parameter",
        archetype: model.archetype,
        axis: "friction",
        value: against,
        feasible: { kind: "alternatives", values: Object.keys(MODEL_FRICTION) },
        reason: `no source read here measured the friction of ${material} on ${against}`,
        fix: "name a material whose pair a source measured",
      });
}

function refuse(
  input: Parameters<typeof createModelError>[0],
): IAutoMovieResult.IFailure<null, IAutoMovieArchetypeError> {
  return { success: false, value: null, errors: [createModelError(input)] };
}
