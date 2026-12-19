import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeSpringboard } from "../../models/gym/AutoMovieArchetypeSpringboard";
import { SPRINGBOARD_BANDS } from "./SPRINGBOARD_BANDS";
import { SPRINGBOARD_UNITS } from "./SPRINGBOARD_UNITS";
import { declareSpringboard } from "./declareSpringboard";

/** Draw and compile a vault's springboard. */
export function createSpringboardArchetype(
  params: AutoMovieArchetypeSpringboard.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeSpringboard.Affordance,
  AutoMovieArchetypeSpringboard.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "springboard",
    units: SPRINGBOARD_UNITS,
    seed,
    fixed: params,
    bands: SPRINGBOARD_BANDS,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareSpringboard(dimensions.value, params.id),
  );
}
