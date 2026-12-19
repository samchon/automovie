import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeUnevenBars } from "../../models/gym/AutoMovieArchetypeUnevenBars";
import { UNEVEN_BARS_BANDS } from "./UNEVEN_BARS_BANDS";
import { UNEVEN_BARS_UNITS } from "./UNEVEN_BARS_UNITS";
import { declareUnevenBars } from "./declareUnevenBars";

/** Draw and compile competition uneven bars at the chosen inner diagonal. */
export function createUnevenBarsArchetype(
  params: AutoMovieArchetypeUnevenBars.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeUnevenBars.Affordance,
  AutoMovieArchetypeUnevenBars.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "unevenBars",
    units: UNEVEN_BARS_UNITS,
    seed,
    fixed: params,
    bands: UNEVEN_BARS_BANDS,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareUnevenBars(dimensions.value, params.id),
  );
}
