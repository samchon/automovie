import type { IAutoMovieModelPart } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

/**
 * A model's part by id. The id names a part the equid's producer always lays.
 */
export function partEquineModel<Id extends string, D extends string>(
  model: AutoMovieArchetype<Id, D>,
  id: string,
): IAutoMovieModelPart {
  return model.parts.find(
    (each: IAutoMovieModelPart): boolean => each.id === id,
  )!;
}
