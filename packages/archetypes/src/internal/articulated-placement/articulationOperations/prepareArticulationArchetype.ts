import { AutoMovieArchetypeArticulation } from "../../../core/AutoMovieArchetypeArticulation";

import { prepareProjection } from "./prepareProjection";
import { prepareModel } from "./prepareModel";

/** Prepares a rest model to evaluate independent travel states and contacts. */
export function prepareArticulationArchetype(
  archetype: string,
  rest: AutoMovieArchetypeArticulation.IPosed,
): (state: ReadonlyMap<string, number>) => AutoMovieArchetypeArticulation.IProjection {
  return prepareProjection(rest, prepareModel(archetype, rest));
}
