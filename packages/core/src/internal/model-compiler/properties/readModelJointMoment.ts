import type {
  IAutoMovieArchetypeError,
  IAutoMovieCompiledModel,
  IAutoMovieModelPart,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IModelBody } from "../IModelBody";
import { createModelError } from "../createModelError";
import { combineModelBodies } from "./combineModelBodies";
import { readModelBodies } from "./readModelBodies";
import { readModelMoment } from "./readModelMoment";
import type { IModelTurningJoint } from "./IModelTurningJoint";
import { readModelTurningJoint } from "./readModelTurningJoint";

/**
 * The moment of inertia at rest, about a turning joint's own axis, of all it
 * carries, the parts on joints that ride it too.
 *
 * Follows `mj_crb` of MuJoCo `da8449a12f` (`src/engine/engine_core_smooth.c`):
 * each body's inertia is added to its parent's, and the joint's diagonal entry
 * reads the sum along its axis. That entry of a joint that slides is a mass, so
 * one is refused.
 *
 * @returns The moment, kg m², or the finding on the joint or on its masses.
 */
export function readModelJointMoment(
  model: Pick<
    IAutoMovieCompiledModel,
    "archetype" | "parts" | "cells" | "affordances" | "masses"
  >,
  id: string,
): IAutoMovieResult<number, IAutoMovieArchetypeError, null> {
  const found: IAutoMovieResult<
    IModelTurningJoint,
    IAutoMovieArchetypeError,
    null
  > = readModelTurningJoint(model, id);
  if (!found.success) return found;

  // A set also visits what is added while it is read.
  const riding: Set<string> = new Set([id]);
  const carried: Set<string> = new Set();
  for (const joint of riding)
    for (const contact of model.affordances) {
      if (contact.rides === joint) riding.add(contact.id);
      if (contact.id === joint)
        for (const part of contact.parts ?? []) carried.add(part);
    }
  const parts: IAutoMovieModelPart[] = model.parts.filter(
    ({ id: part }: IAutoMovieModelPart): boolean => carried.has(part),
  );
  const unknown: IAutoMovieModelPart[] = parts.filter(
    ({ id: part }: IAutoMovieModelPart): boolean =>
      !Object.hasOwn(model.masses, part),
  );
  if (unknown.length !== 0)
    return {
      success: false,
      value: null,
      errors: unknown.map(({ id: part }: IAutoMovieModelPart) =>
        createModelError({
          kind: "parameter",
          archetype: model.archetype,
          axis: "mass",
          value: part,
          reason: `"${part}" moves with "${id}" and has no declared mass`,
          fix: "declare a mass for every part that moves with the joint",
        }),
      ),
    };
  const bodies: IModelBody[] = readModelBodies(model, parts);
  let mass: number = 0;
  for (const body of bodies) mass += body.mass;
  if (!(mass > 0))
    return {
      success: false,
      value: null,
      errors: [
        createModelError({
          kind: "articulation",
          archetype: model.archetype,
          axis: id,
          value: mass,
          reason: `"${id}" carries no part with mass`,
          fix: "name a joint that carries a part with mass",
        }),
      ],
    };
  return readModelMoment(
    {
      archetype: model.archetype,
      properties: combineModelBodies(bodies, mass),
    },
    found.value.point,
    found.value.axis,
  );
}
