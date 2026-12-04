import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeAppliance } from "../../architecture/AutoMovieArchetypeAppliance";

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
