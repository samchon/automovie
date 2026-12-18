import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeWaterPoloBall } from "../../models/sport/equipment/AutoMovieArchetypeWaterPoloBall";
import { WATER_POLO_BALL_RULES_SOURCE } from "./WATER_POLO_BALL_RULES_SOURCE";

/** The water polo ball's regulation circumference for the senior men's game and regulation mass. */
export const WATER_POLO_BALL_BANDS: Readonly<
  Record<AutoMovieArchetypeWaterPoloBall.Dimension, IAutoMovieModelBand>
> = {
  circumference: AutoMovieArchetypeBand.metres(
    0.68,
    0.71,
    WATER_POLO_BALL_RULES_SOURCE,
  ),
  mass: AutoMovieArchetypeBand.of("kg", 0.4, 0.45, WATER_POLO_BALL_RULES_SOURCE),
};
