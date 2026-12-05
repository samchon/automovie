import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeAppliance } from "../../architecture/AutoMovieArchetypeAppliance";

/** Read a saved appliance recipe and call the corresponding fixed producer. */
export function createApplianceArchetype(
  params: AutoMovieArchetypeAppliance.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeAppliance.Affordance,
  AutoMovieArchetypeAppliance.Dimension
> {
  const kind: AutoMovieArchetypeAppliance.Kind = params.kind;
  return AutoMovieArchetypeAppliance.PRODUCERS[kind](params, seed);
}
