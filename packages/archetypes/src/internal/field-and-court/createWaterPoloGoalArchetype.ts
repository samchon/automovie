import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeWaterPoloGoal } from "../../models/sport/field/AutoMovieArchetypeWaterPoloGoal";
import { WATER_POLO_GOAL_BANDS } from "./WATER_POLO_GOAL_BANDS";
import { WATER_POLO_GOAL_UNITS } from "./WATER_POLO_GOAL_UNITS";
import { declareWaterPoloGoal } from "./declareWaterPoloGoal";

/** Declare a floating water polo goal. */
export function createWaterPoloGoalArchetype(
  params: AutoMovieArchetypeWaterPoloGoal.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWaterPoloGoal.Affordance,
  AutoMovieArchetypeWaterPoloGoal.Dimension
> {
  return declareWaterPoloGoal({
    family: "waterPoloGoal",
    units: WATER_POLO_GOAL_UNITS,
    seed,
    limits: {
      mass: { unit: "kg", minimum: 0, open: "minimum", maximum: null, required: true, source: "Weigh the complete assembly in kilograms." },
    },
    fixed: params,
    bands: WATER_POLO_GOAL_BANDS,
  }, params);
}
