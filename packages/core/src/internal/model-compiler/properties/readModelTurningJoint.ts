import type {
  IAutoMovieAffordance,
  IAutoMovieArchetypeError,
  IAutoMovieCompiledModel,
  IAutoMovieJoint,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { ARTICULATION_KINDS } from "../../affordance-admission/ARTICULATION_KINDS";
import { articulationJoint } from "../../entity-preparation/articulationJoint";
import { rotateVector } from "../../rotation/quaternion/rotateVector";
import { createModelError } from "../createModelError";

/** The line a joint turns about, in the model's space at rest. */
export interface IModelTurningJoint {
  /** A point of the line, metres. */
  readonly point: IAutoMovieVector3;

  /** Unit direction. */
  readonly axis: IAutoMovieVector3;
}

/** Find a joint that turns about one axis, or refuse the name with them all. */
export function readModelTurningJoint(
  model: Pick<IAutoMovieCompiledModel, "archetype" | "affordances">,
  id: string,
): IAutoMovieResult<IModelTurningJoint, IAutoMovieArchetypeError, null> {
  const turning: Map<string, IModelTurningJoint> = new Map();
  for (const contact of model.affordances) {
    if (!ARTICULATION_KINDS.includes(contact.kind)) continue;
    const { frame }: IAutoMovieAffordance = contact;
    const joint: IAutoMovieJoint = articulationJoint(contact);
    if (joint.type === "revolute" || joint.type === "continuous")
      turning.set(contact.id, {
        point: frame.translation,
        axis: rotateVector(frame.rotation, joint.axis),
      });
  }
  const found: IModelTurningJoint | undefined = turning.get(id);
  if (found === undefined)
    return {
      success: false,
      value: null,
      errors: [
        createModelError({
          kind: "articulation",
          archetype: model.archetype,
          axis: "joint",
          value: id,
          feasible: { kind: "alternatives", values: [...turning.keys()] },
          reason: `the model has no joint "${id}" that turns about one axis`,
          fix: "name one of its turning joints",
        }),
      ],
    };
  return { success: true, value: found };
}
