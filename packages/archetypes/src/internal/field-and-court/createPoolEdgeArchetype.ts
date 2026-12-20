import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypePoolEdge } from "../../models/sport/field/AutoMovieArchetypePoolEdge";
import { POOL_EDGE_BANDS } from "./POOL_EDGE_BANDS";
import { POOL_EDGE_UNITS } from "./POOL_EDGE_UNITS";
import { declarePoolEdge } from "./declarePoolEdge";

/** Declare a pool's deck edge or starting platform. */
export function createPoolEdgeArchetype(
  params: AutoMovieArchetypePoolEdge.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePoolEdge.Affordance,
  AutoMovieArchetypePoolEdge.Dimension
> {
  return declarePoolEdge({
    family: "poolEdge",
    units: POOL_EDGE_UNITS,
    seed,
    limits: {
      mass: { unit: "kg", minimum: 0, open: "minimum", maximum: null, required: true, source: "Weigh the complete assembly in kilograms." },
    },
    fixed: params,
    choices: {
      kind: {
        value: params.kind,
        options: {
          deckEdge: { bands: POOL_EDGE_BANDS.deckEdge },
          startingPlatform: { bands: POOL_EDGE_BANDS.startingPlatform },
        },
      },
    },
  }, params);
}
