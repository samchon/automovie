import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeShrub } from "../../models/nature/AutoMovieArchetypeShrub";
import { SHRUB_BANDS } from "./SHRUB_BANDS";
import { SHRUB_UNITS } from "./SHRUB_UNITS";
import { declareShrub } from "./declareShrub";

/** Draw and compile a common boxwood. */
export function createShrub(
  params: AutoMovieArchetypeShrub.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeShrub.Affordance,
  AutoMovieArchetypeShrub.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeShrub.Dimension,
    object
  >({
    family: "shrub",
    units: SHRUB_UNITS,
    seed,
    fixed: params,
    bands: SHRUB_BANDS,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declareShrub(dimensions.value, params.id));
}
