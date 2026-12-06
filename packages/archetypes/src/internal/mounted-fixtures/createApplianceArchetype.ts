import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import type { AutoMovieArchetypeAppliance } from "../../architecture/AutoMovieArchetypeAppliance";
import { APPLIANCE_PRODUCERS } from "./APPLIANCE_PRODUCERS";

/** Read a saved appliance recipe and call the corresponding fixed producer. */
export function createApplianceArchetype(
  params: AutoMovieArchetypeAppliance.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeAppliance.Affordance,
  AutoMovieArchetypeAppliance.Dimension
> {
  const kind: AutoMovieArchetypeAppliance.Kind = params.kind;
  return APPLIANCE_PRODUCERS[kind](params, seed);
}
