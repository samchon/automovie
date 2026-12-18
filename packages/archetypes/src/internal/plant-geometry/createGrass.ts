import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeGrass } from "../../models/nature/AutoMovieArchetypeGrass";
import { GRASS_BANDS } from "./GRASS_BANDS";
import { GRASS_UNITS } from "./GRASS_UNITS";
import { declareGrass } from "./declareGrass";

/** Draw and compile a little bluestem clump. */
export function createGrass(
  params: AutoMovieArchetypeGrass.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeGrass.Affordance,
  AutoMovieArchetypeGrass.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeGrass.Dimension,
    object
  >({
    family: "grass",
    units: GRASS_UNITS,
    seed,
    fixed: params,
    bands: GRASS_BANDS,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declareGrass(dimensions.value, params.id));
}
