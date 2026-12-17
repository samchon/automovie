import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { CAR_MASS_DIMENSIONS } from "./CAR_MASS_DIMENSIONS";
import { CAR_RECIPE_DIMENSIONS } from "./CAR_RECIPE_DIMENSIONS";
import { CAR_SHELL_DIMENSIONS } from "./CAR_SHELL_DIMENSIONS";
import type { ICarDraw } from "./ICarDraw";
import type { ICarSnapshot } from "./ICarSnapshot";
import { drawCarArchetype } from "./drawCarArchetype";
import { matchesCarInput } from "./matchesCarInput";

/** Carry only facts whose complete resolved dependencies still agree. */
export function prepareCarSnapshot(
  fields: ICarDraw["fields"],
  seed: number | undefined,
  prior?: ICarSnapshot,
): AutoMovieArchetype.IAdmission<ICarSnapshot> {
  const before: ICarDraw | undefined = prior?.car;
  const retained: ICarDraw | undefined =
    before !== undefined &&
    Object.is(seed, before.seed) &&
    fields.kind === before.fields.kind &&
    fields.model === before.fields.model &&
    fields.tyre === before.fields.tyre ? before : undefined;
  if (
    retained !== undefined && fields.drive === retained.fields.drive &&
    CAR_RECIPE_DIMENSIONS.every((axis) => Object.is(fields[axis], retained.fields[axis]))
  )
    return { success: true, value: { ...prior, car: retained } };
  const result: ReturnType<typeof drawCarArchetype> = drawCarArchetype(
    fields,
    seed,
    seed === undefined ? undefined : retained,
  );
  if (!result.success) return result;
  const car: ICarDraw = result.value;
  const next: ICarSnapshot = { car };
  if (prior !== undefined) {
    if (prior.car.kind === car.kind) {
      if (prior.plan !== undefined) next.plan = prior.plan;
      if (prior.shell !== undefined &&
        CAR_SHELL_DIMENSIONS.every((axis) => Object.is(prior.car.d[axis], car.d[axis])))
        next.shell = prior.shell;
      if (prior.mass !== undefined && prior.car.side === car.side &&
        CAR_MASS_DIMENSIONS.every((axis) => Object.is(prior.car.d[axis], car.d[axis])))
        next.mass = prior.mass;
    }
    if (
      prior.centres !== undefined &&
      matchesCarInput("centre", prior.car.d, car.d)
    )
      next.centres = prior.centres;
    if (
      prior.rows !== undefined &&
      matchesCarInput("steering", prior.car.d, car.d)
    )
      next.rows = prior.rows;
  }
  return { success: true, value: next };
}
