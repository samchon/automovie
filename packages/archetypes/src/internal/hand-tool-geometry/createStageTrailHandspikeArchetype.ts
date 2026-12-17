import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeStageTrailHandspike } from "../../props/equipment/AutoMovieArchetypeStageTrailHandspike";
import { FIELD_IMPLEMENTS_BANDS } from "./FIELD_IMPLEMENTS_BANDS";
import { declareStageTrailHandspike } from "./declareStageTrailHandspike";

/** Draw and compile a field carriage's trail handspike. */
export function createStageTrailHandspikeArchetype(
  params: AutoMovieArchetypeStageTrailHandspike.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeStageTrailHandspike.Affordance,
  AutoMovieArchetypeStageTrailHandspike.Dimension
> {
  const dimensions =
    AutoMovieCoreModelCompiler.draw<AutoMovieArchetypeStageTrailHandspike.Dimension>(
      {
        family: "longTool",
        units: { length: "m", mass: "kg" },
        seed,
        fixed: params,
        bands: FIELD_IMPLEMENTS_BANDS.trailHandspike,
      },
    );
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareStageTrailHandspike(dimensions.value, params.id),
  );
}
