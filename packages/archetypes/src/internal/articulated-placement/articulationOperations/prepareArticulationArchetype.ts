import { AutoMovieArchetypeArticulation } from "../../../core/AutoMovieArchetypeArticulation";

import { prepareProjection } from "./prepareProjection";
import { prepareModel } from "./prepareModel";

export function prepareArticulationArchetype(
  archetype: string,
  rest: AutoMovieArchetypeArticulation.IPosed,
): (state: ReadonlyMap<string, number>) => AutoMovieArchetypeArticulation.IProjection {
  return prepareProjection(rest, prepareModel(archetype, rest));
}
