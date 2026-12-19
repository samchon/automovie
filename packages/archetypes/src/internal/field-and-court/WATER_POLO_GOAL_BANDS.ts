import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeWaterPoloGoal } from "../../models/sport/field/AutoMovieArchetypeWaterPoloGoal";
import { WATER_POLO_GOAL_RULES_SOURCE } from "./WATER_POLO_GOAL_RULES_SOURCE";

/** The band of each water polo goal dimension. */
export const WATER_POLO_GOAL_BANDS: Readonly<
  Record<AutoMovieArchetypeWaterPoloGoal.Dimension, IAutoMovieModelBand>
> = {
  width: AutoMovieArchetypeBand.metres(3, 3, WATER_POLO_GOAL_RULES_SOURCE),
  height: AutoMovieArchetypeBand.metres(0.9, 0.9, WATER_POLO_GOAL_RULES_SOURCE),
  bar: AutoMovieArchetypeBand.metres(0.075, 0.075, WATER_POLO_GOAL_RULES_SOURCE),
  depth: AutoMovieArchetypeBand.metres(
    0.55,
    0.55,
    `${WATER_POLO_GOAL_RULES_SOURCE}. Film pocket deeper than the 0.30 m minimum.`,
    true,
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    35,
    35,
    AutoMovieArchetypeBand.TYPICAL_MASS,
    true,
  ),
};
