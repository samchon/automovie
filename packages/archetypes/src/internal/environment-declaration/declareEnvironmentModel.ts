import type {
  IAutoMovieArchetypeError,
  IAutoMovieEnvironmentModel,
  IAutoMovieEnvironmentModelSource,
  IAutoMovieEnvironmentObject,
  IAutoMovieModel,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { declareModelSource } from "./declareModelSource";
import { declareRigidFrame } from "./declareRigidFrame";

/** The model or declaration identity that runs a finding about the supplied model. */
function declareModelName(
  model: IAutoMovieModel | IAutoMovieEnvironmentModelSource,
): string {
  if (!("type" in model)) return model.id;
  return model.type === "compiled"
    ? model.model.id
    : (model.declaration.id ?? model.declaration.dimensions.family);
}

/**
 * A supplied model with its anchors, support and prop facts, as an object for the
 * environment compiler.
 *
 * @param input The model and what its author states about it.
 * @returns The object, or a finding for each scaled anchor.
 */
export function declareEnvironmentModel({
  model,
  anchors,
  space,
  prop,
}: IAutoMovieEnvironmentModel): IAutoMovieResult<
  IAutoMovieEnvironmentObject,
  IAutoMovieArchetypeError,
  null
> {
  const errors: IAutoMovieArchetypeError[] = [];
  const frames: Record<string, IAutoMovieRigidTransform> = {};
  for (const [name, frame] of Object.entries(anchors ?? {})) {
    const rigid: ReturnType<typeof declareRigidFrame> = declareRigidFrame(
      declareModelName(model),
      `anchors.${name}`,
      frame,
    );
    if (rigid.success) frames[name] = rigid.value;
    else errors.push(...rigid.errors);
  }
  if (errors.length !== 0) return { success: false, value: null, errors };
  return {
    success: true,
    value: {
      type: "object",
      model: declareModelSource(model),
      ...(anchors === undefined ? {} : { anchors: frames }),
      ...(space === undefined ? {} : { space }),
      ...(prop === undefined ? {} : { prop }),
    },
  };
}
