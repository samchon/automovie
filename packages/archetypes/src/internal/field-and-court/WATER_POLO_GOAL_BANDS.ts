import type { IAutoMovieModelValue } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeWaterPoloGoal } from "../../models/sport/field/AutoMovieArchetypeWaterPoloGoal";
import { WATER_POLO_GOAL_RULES_SOURCE } from "./WATER_POLO_GOAL_RULES_SOURCE";

/** The band of each water polo goal dimension. */
export const WATER_POLO_GOAL_BANDS: Readonly<
  Partial<Record<AutoMovieArchetypeWaterPoloGoal.Dimension, IAutoMovieModelValue>>
> = {
  width: AutoMovieArchetypeBand.value("m", 3, WATER_POLO_GOAL_RULES_SOURCE),
  height: AutoMovieArchetypeBand.value("m", 0.9, WATER_POLO_GOAL_RULES_SOURCE),
  bar: AutoMovieArchetypeBand.value("m", 0.075, WATER_POLO_GOAL_RULES_SOURCE),
};
