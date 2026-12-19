import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { AutoMovieArchetypeStartingGate } from "../../models/sport/field/AutoMovieArchetypeStartingGate";
import { declareStartingGate } from "./declareStartingGate";

/** Draw and compile a horse-racing starting gate. */
export function createStartingGateArchetype(
  params: AutoMovieArchetypeStartingGate.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeStartingGate.Affordance,
  AutoMovieArchetypeStartingGate.Dimension
> {
  const dimensions =
    AutoMovieCoreModelCompiler.draw<AutoMovieArchetypeStartingGate.Dimension>({
      family: "startingGate",
      units: AutoMovieArchetypeStartingGate.UNITS,
      seed,
      fixed: {
        ...params,
        stalls: params.stalls ?? AutoMovieArchetypeStartingGate.STALLS,
      },
      bands: AutoMovieArchetypeStartingGate.BANDS,
    });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareStartingGate(dimensions.value, params.id),
  );
}
