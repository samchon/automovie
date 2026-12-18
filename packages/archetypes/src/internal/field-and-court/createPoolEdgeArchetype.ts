import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypePoolEdge } from "../../models/sport/field/AutoMovieArchetypePoolEdge";
import { POOL_EDGE_BANDS } from "./POOL_EDGE_BANDS";
import { POOL_EDGE_UNITS } from "./POOL_EDGE_UNITS";
import { declarePoolEdge } from "./declarePoolEdge";

/** Draw and compile a pool's deck edge or starting platform. */
export function createPoolEdgeArchetype(
  params: AutoMovieArchetypePoolEdge.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypePoolEdge.Affordance,
  AutoMovieArchetypePoolEdge.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypePoolEdge.Dimension,
    { kind: AutoMovieArchetypePoolEdge.Kind }
  >({
    family: "poolEdge",
    units: POOL_EDGE_UNITS,
    seed,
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
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declarePoolEdge(dimensions.value, params.id),
  );
}
