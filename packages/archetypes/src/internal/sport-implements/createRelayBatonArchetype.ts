import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeRelayBaton } from "../../models/sport/equipment/AutoMovieArchetypeRelayBaton";
import { RELAY_BATON_BANDS } from "./RELAY_BATON_BANDS";
import { RELAY_BATON_UNITS } from "./RELAY_BATON_UNITS";
import { declareRelayBaton } from "./declareRelayBaton";

/** Declare a relay baton. */
export function createRelayBatonArchetype(
  params: AutoMovieArchetypeRelayBaton.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRelayBaton.Affordance,
  AutoMovieArchetypeRelayBaton.Dimension
> {
  return declareRelayBaton({
    family: "relayBaton",
    units: RELAY_BATON_UNITS,
    seed,
    fixed: params,
    limits: {
      mass: { unit: "kg", required: true, minimum: 0.05, maximum: null, source: "World Athletics TR24 baton minimum mass" },
    },
    bands: RELAY_BATON_BANDS,
  }, params);
}
