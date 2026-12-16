import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { CAR_RECIPE_DIMENSIONS } from "./CAR_RECIPE_DIMENSIONS";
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
  if (
    before !== undefined &&
    Object.is(seed, before.seed) &&
    fields.kind === before.fields.kind &&
    fields.drive === before.fields.drive &&
    fields.model === before.fields.model &&
    fields.tyre === before.fields.tyre &&
    CAR_RECIPE_DIMENSIONS.every((axis) => Object.is(fields[axis], before.fields[axis]))
  )
    return { success: true, value: { ...prior, car: before } };
  const result: ReturnType<typeof drawCarArchetype> = drawCarArchetype(fields, seed);
  if (!result.success) return result;
  const car: ICarDraw = result.value;
  const next: ICarSnapshot = { car };
  if (prior !== undefined) {
    if (prior.centres !== undefined && matchesCarInput("centre", prior.car.d, car.d))
      next.centres = prior.centres;
    if (prior.rows !== undefined && matchesCarInput("steering", prior.car.d, car.d))
      next.rows = prior.rows;
  }
  return { success: true, value: next };
}
