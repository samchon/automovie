import type {
  IAutoMovieArchetypeError,
  IAutoMovieGarmentDeclaration,
} from "@automovie/interface";

import { createModelError } from "../model-compiler/createModelError";

/** Refuse one stated part of a garment. */
export function createGarmentError(
  declaration: Pick<IAutoMovieGarmentDeclaration, "name">,
  axis: string,
  value: unknown,
  reason: string,
  fix: string = `correct "${axis}" or the figures it was written from`,
  feasible: IAutoMovieArchetypeError["feasible"] = null,
): IAutoMovieArchetypeError {
  return createModelError({
    kind: "parameter",
    archetype: declaration.name,
    axis,
    value,
    feasible,
    reason,
    fix,
  });
}
