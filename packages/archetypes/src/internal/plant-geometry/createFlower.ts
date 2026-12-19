import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeFlower } from "../../models/nature/AutoMovieArchetypeFlower";
import { FLOWER_BANDS } from "./FLOWER_BANDS";
import { FLOWER_UNITS } from "./FLOWER_UNITS";
import { declareFlower } from "./declareFlower";

/** Draw and compile an oxeye daisy. */
export function createFlower(
  params: AutoMovieArchetypeFlower.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeFlower.Affordance,
  AutoMovieArchetypeFlower.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeFlower.Dimension,
    object
  >({
    family: "flower",
    units: FLOWER_UNITS,
    seed,
    fixed: params,
    bands: FLOWER_BANDS,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareFlower(dimensions.value, params.id),
  );
}
