import { AutoMovieCoreModelCompiler } from "@automovie/core";

import type { AutoMovieArchetypeHatch } from "../../models/architecture/building/AutoMovieArchetypeHatch";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { HATCH_BANDS } from "./HATCH_BANDS";
import { HATCH_UNITS } from "./HATCH_UNITS";
import { declareHatch } from "./declareHatch";

/** Draw and compile a steel roof hatch with its curb at model Y zero. */
export function createHatchArchetype(
  params: AutoMovieArchetypeHatch.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeHatch.Affordance,
  AutoMovieArchetypeHatch.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "hatch",
    units: HATCH_UNITS,
    seed,
    fixed: params,
    bands: HATCH_BANDS,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declareHatch(dimensions.value, params.id));
}
