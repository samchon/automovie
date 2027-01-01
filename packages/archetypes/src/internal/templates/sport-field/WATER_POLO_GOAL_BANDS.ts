import type { AutoMovieArchetypeWaterPoloGoal } from "../../../templates/sport/field/AutoMovieArchetypeWaterPoloGoal";
import type { IAutoMovieModelValue } from "@automovie/interface";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { WATER_POLO_GOAL_RULES_SOURCE } from "./WATER_POLO_GOAL_RULES_SOURCE";

export const WATER_POLO_GOAL_BANDS: Readonly<Partial<Record<AutoMovieArchetypeWaterPoloGoal.Dimension, IAutoMovieModelValue>>> = {
  width: AutoMovieArchetypeDraw.value("m", 3, WATER_POLO_GOAL_RULES_SOURCE),
  height: AutoMovieArchetypeDraw.value("m", 0.9, WATER_POLO_GOAL_RULES_SOURCE),
  bar: AutoMovieArchetypeDraw.value("m", 0.075, WATER_POLO_GOAL_RULES_SOURCE),
};
