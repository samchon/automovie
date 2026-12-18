import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeStilt } from "../../models/gym/AutoMovieArchetypeStilt";
import { STILT_BANDS } from "./STILT_BANDS";
import { STILT_UNITS } from "./STILT_UNITS";
import { declareStilt } from "./declareStilt";

/** Draw and compile a walking stilt. */
export function createStilt(
  params: AutoMovieArchetypeStilt.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeStilt.Affordance,
  AutoMovieArchetypeStilt.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "stilt",
    units: STILT_UNITS,
    seed,
    fixed: params,
    bands: STILT_BANDS,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declareStilt(dimensions.value, params.id));
}
