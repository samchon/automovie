import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypePoloMallet } from "../../models/sport/equipment/AutoMovieArchetypePoloMallet";
import { POLO_MALLET_BANDS } from "./POLO_MALLET_BANDS";
import { POLO_MALLET_UNITS } from "./POLO_MALLET_UNITS";
import { declarePoloMallet } from "./declarePoloMallet";

/** Draw and compile a polo mallet. */
export function createPoloMalletArchetype(
  params: AutoMovieArchetypePoloMallet.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypePoloMallet.Affordance,
  AutoMovieArchetypePoloMallet.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "poloMallet",
    units: POLO_MALLET_UNITS,
    seed,
    fixed: params,
    bands: POLO_MALLET_BANDS,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declarePoloMallet(dimensions.value, params.id),
  );
}
