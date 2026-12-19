import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeRelayBaton } from "../../models/sport/equipment/AutoMovieArchetypeRelayBaton";
import { RELAY_BATON_BANDS } from "./RELAY_BATON_BANDS";
import { RELAY_BATON_UNITS } from "./RELAY_BATON_UNITS";
import { declareRelayBaton } from "./declareRelayBaton";

/** Draw and compile a relay baton. */
export function createRelayBatonArchetype(
  params: AutoMovieArchetypeRelayBaton.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeRelayBaton.Affordance,
  AutoMovieArchetypeRelayBaton.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "relayBaton",
    units: RELAY_BATON_UNITS,
    seed,
    fixed: params,
    bands: RELAY_BATON_BANDS,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareRelayBaton(dimensions.value, params.id),
  );
}
