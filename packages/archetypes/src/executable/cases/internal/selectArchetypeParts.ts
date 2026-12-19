import type { IAutoMovieModelPart } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../../models/core/AutoMovieArchetype";

/**
 * The model's parts with these ids, or all of them.
 *
 * @throws {Error} For an id the model lacks, so a renamed part cannot pass a
 *   promise about it.
 */
export function selectArchetypeParts(
  model: AutoMovieArchetype,
  ids: readonly string[] | null,
): IAutoMovieModelPart[] {
  if (ids === null) return model.parts;
  return ids.map((id: string): IAutoMovieModelPart => {
    const part: IAutoMovieModelPart | undefined = model.parts.find(
      (candidate: IAutoMovieModelPart): boolean => candidate.id === id,
    );
    if (part === undefined)
      throw new Error(
        `no part "${id}"; its parts are ${model.parts.map((one: IAutoMovieModelPart): string => one.id).join(", ")}`,
      );
    return part;
  });
}
