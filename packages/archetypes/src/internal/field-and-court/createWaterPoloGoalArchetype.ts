import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeWaterPoloGoal } from "../../models/sport/field/AutoMovieArchetypeWaterPoloGoal";
import { WATER_POLO_GOAL_BANDS } from "./WATER_POLO_GOAL_BANDS";
import { WATER_POLO_GOAL_UNITS } from "./WATER_POLO_GOAL_UNITS";
import { declareWaterPoloGoal } from "./declareWaterPoloGoal";

/** Draw and compile a floating water polo goal. */
export function createWaterPoloGoalArchetype(
  params: AutoMovieArchetypeWaterPoloGoal.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeWaterPoloGoal.Affordance,
  AutoMovieArchetypeWaterPoloGoal.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "waterPoloGoal",
    units: WATER_POLO_GOAL_UNITS,
    seed,
    fixed: params,
    bands: WATER_POLO_GOAL_BANDS,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareWaterPoloGoal(dimensions.value, params.id),
  );
}
