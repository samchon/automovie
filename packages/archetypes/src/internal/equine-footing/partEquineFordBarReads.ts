import type { IAutoMovieModelPart } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

/*
 * Read the articulated bar a ford clearance calculation uses.
 */
/**
 * A part of a model.
 */
export function partEquineFordBarReads(
  model: Pick<AutoMovieArchetype, "parts">,
  id: string,
): IAutoMovieModelPart {
  const found: IAutoMovieModelPart | undefined = model.parts.find(
    (candidate: IAutoMovieModelPart): boolean => candidate.id === id,
  );
  if (found?.transform === undefined || found.transform === null)
    throw new RangeError(`The crossing needs the transformed ${id} part`);
  return found;
}
