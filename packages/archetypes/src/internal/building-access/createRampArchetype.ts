import { AutoMovieCoreModelCompiler } from "@automovie/core";

import type { AutoMovieArchetypeRamp } from "../../models/architecture/structure/AutoMovieArchetypeRamp";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { RAMP_BANDS } from "./RAMP_BANDS";
import { RAMP_UNITS } from "./RAMP_UNITS";
import { declareRamp } from "./declareRamp";

/** Draw and compile a straight ramp that rises along `+Z` from the floor. */
export function createRampArchetype(
  params: AutoMovieArchetypeRamp.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeRamp.Affordance,
  AutoMovieArchetypeRamp.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "ramp",
    units: RAMP_UNITS,
    seed,
    fixed: params,
    bands: RAMP_BANDS,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declareRamp(dimensions.value, params.id));
}
