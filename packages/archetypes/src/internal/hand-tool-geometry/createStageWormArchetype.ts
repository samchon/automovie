import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeStageWorm } from "../../props/equipment/AutoMovieArchetypeStageWorm";
import { FIELD_IMPLEMENTS_BANDS } from "./FIELD_IMPLEMENTS_BANDS";
import { declareStageWorm } from "./declareStageWorm";

/** Draw and compile a field gun's worm. */
export function createStageWormArchetype(
  params: AutoMovieArchetypeStageWorm.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeStageWorm.Affordance,
  AutoMovieArchetypeStageWorm.Dimension
> {
  const dimensions =
    AutoMovieCoreModelCompiler.draw<AutoMovieArchetypeStageWorm.Dimension>({
      family: "longTool",
      units: { length: "m", shaftDiameter: "m", mass: "kg" },
      seed,
      fixed: params,
      bands: FIELD_IMPLEMENTS_BANDS.worm,
    });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareStageWorm(dimensions.value, params.id),
  );
}
