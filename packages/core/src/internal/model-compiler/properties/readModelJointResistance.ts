import type {
  IAutoMovieAffordance,
  IAutoMovieArchetypeError,
  IAutoMovieCompiledModel,
  IAutoMovieHingeResistance,
  IAutoMovieResult,
} from "@automovie/interface";

import { cross } from "../../vectors/vector3/cross";
import { length } from "../../vectors/vector3/length";
import { subtract } from "../../vectors/vector3/subtract";
import { createModelError } from "../createModelError";
import { readModelJointMoment } from "./readModelJointMoment";
import type { IModelTurningJoint } from "./IModelTurningJoint";
import { readModelTurningJoint } from "./readModelTurningJoint";

/**
 * What resists a turning joint at rest: the moment of what it carries, and the
 * torque of a measured force that just moves it when applied at a site, square
 * to the line from the axis.
 *
 * The lever arm is the length of the site's column in `mj_jac` of MuJoCo
 * `da8449a12f` (`src/engine/engine_core_util.c`): the joint's axis crossed with
 * the offset from it.
 */
export function readModelJointResistance(
  model: Pick<
    IAutoMovieCompiledModel,
    "archetype" | "parts" | "cells" | "affordances" | "masses"
  >,
  id: string,
  { force, at }: IAutoMovieCompiledModel.IPull,
): IAutoMovieResult<
  IAutoMovieHingeResistance,
  IAutoMovieArchetypeError,
  null
> {
  const joint: IAutoMovieResult<
    IModelTurningJoint,
    IAutoMovieArchetypeError,
    null
  > = readModelTurningJoint(model, id);
  if (!joint.success) return joint;
  const errors: IAutoMovieArchetypeError[] = [];
  const site: IAutoMovieAffordance | undefined = model.affordances.find(
    (affordance: IAutoMovieAffordance): boolean => affordance.id === at,
  );
  if (site === undefined)
    errors.push(
      createModelError({
        kind: "affordance",
        archetype: model.archetype,
        axis: "at",
        value: at,
        feasible: {
          kind: "alternatives",
          values: model.affordances.map(({ id }): string => id),
        },
        reason: `the model has no joint or site "${at}"`,
        fix: "name the site the force was measured at",
      }),
    );
  if (!(force >= 0 && force < Infinity))
    errors.push(
      createModelError({
        kind: "parameter",
        archetype: model.archetype,
        axis: "force",
        value: force,
        reason: `a force of ${force} N is negative or not finite`,
        fix: "state the measured force in newtons",
      }),
    );
  if (errors.length !== 0) return { success: false, value: null, errors };
  const inertia: IAutoMovieResult<number, IAutoMovieArchetypeError, null> =
    readModelJointMoment(model, id);
  if (!inertia.success) return inertia;
  const { point, axis } = joint.value;
  return {
    success: true,
    value: {
      inertia: inertia.value,
      frictionTorque:
        force *
        length(cross(axis, subtract(site!.frame.translation, point))),
    },
  };
}
