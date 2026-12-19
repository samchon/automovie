import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeHeavyBag } from "../../models/gym/AutoMovieArchetypeHeavyBag";
import { HEAVY_BAG_BANDS } from "./HEAVY_BAG_BANDS";
import { HEAVY_BAG_UNITS } from "./HEAVY_BAG_UNITS";
import { declareHeavyBag } from "./declareHeavyBag";

/** Draw and compile a hanging heavy bag. */
export function createHeavyBagArchetype(
  params: AutoMovieArchetypeHeavyBag.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeHeavyBag.Affordance,
  AutoMovieArchetypeHeavyBag.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "heavyBag",
    units: HEAVY_BAG_UNITS,
    seed,
    fixed: params,
    bands: HEAVY_BAG_BANDS,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareHeavyBag(dimensions.value, params.id),
  );
}
