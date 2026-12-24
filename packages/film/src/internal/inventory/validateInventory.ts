import type {
  IAutoMovieConstraintError,
  IAutoMovieMeasureRenderInventory,
  IAutoMovieModel,
} from "@automovie/interface";

import { inventoryError } from "./inventoryError";

export function validateInventory(
  { settings, subject }: IAutoMovieMeasureRenderInventory.IProps, byId: Map<string, IAutoMovieModel>,
): IAutoMovieConstraintError[] {
  const errors: IAutoMovieConstraintError[] = [];
  function count(path: string, value: number, minimum: number): void {
    if (!Number.isSafeInteger(value) || value < minimum)
      errors.push(inventoryError(path, value, "Expected a safe integer of at least " + minimum + "."));
  }
  if (settings) {
    const ratio: number = settings.pixelRatio;
    if (ratio <= 0)
      errors.push(inventoryError("$input.settings.pixelRatio", ratio, "A raster needs a finite positive pixel ratio."));
    for (const axis of ["width", "height"] as const) {
      const side: number = settings[axis];
      const path: string = "$input.settings." + axis;
      count(path, side, 1);
      if (subject.film && Number.isSafeInteger(side) && side > 0 && ratio > 0)
        count(path, Math.round(side * ratio), 1);
    }
  }
  for (const [i, model] of subject.models.entries()) {
    if (byId.has(model.id)) errors.push(inventoryError(`$input.subject.models[${i}].id`, model.id,
      "More than one model has this id.", "type"));
    else byId.set(model.id, model);
  }
  for (const [i, effect] of (subject.effects ?? []).entries())
    count(`$input.subject.effects[${i}].recipe.budget.maxParticles`, effect.recipe.budget.maxParticles, 1);
  for (const [i, planting] of (subject.plantings ?? []).entries())
    for (const part of ["wood", "leaves"] as const) {
      const prototype = planting[part];
      if (prototype) for (const field of ["triangles", "vertices"] as const)
        count(`$input.subject.plantings[${i}].${part}.${field}`, prototype[field], 0);
    }
  for (const [i, body] of (subject.waterBodies ?? []).entries())
    if (!body.domain) for (const field of ["cells", "particles"] as const) {
      const value: number | null = body[field];
      if (value !== null)
        count(`$input.subject.waterBodies[${i}].${field}`, value, 0);
    }
  for (const [i, { cost }] of (subject.drawables ?? []).entries())
    if (cost) for (
      const field of
      ["triangles", "vertices", "drawCalls", "instanceSlots", "geometryBytes"] as const
    )
      count(`$input.subject.drawables[${i}].cost.${field}`, cost[field], 0);
  return errors;
}
