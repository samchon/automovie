import { AutoMovieCoreModelCompiler } from "@automovie/core";

import type { AutoMovieArchetypeRoundabout } from "../../models/architecture/structure/AutoMovieArchetypeRoundabout";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { ROUNDABOUT_BANDS } from "./ROUNDABOUT_BANDS";
import { ROUNDABOUT_UNITS } from "./ROUNDABOUT_UNITS";
import { declareRoundabout } from "./declareRoundabout";

/** Draw and compile a playground roundabout's base. */
export function createRoundaboutArchetype(
  params: AutoMovieArchetypeRoundabout.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeRoundabout.Affordance,
  AutoMovieArchetypeRoundabout.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeRoundabout.Dimension,
    object
  >({
    family: "roundabout",
    units: ROUNDABOUT_UNITS,
    seed,
    fixed: params,
    bands: ROUNDABOUT_BANDS,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareRoundabout(dimensions.value, params.id),
  );
}
