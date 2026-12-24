import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeWaterPoloBall } from "../../models/sport/equipment/AutoMovieArchetypeWaterPoloBall";
import { WATER_POLO_BALL_RULES_SOURCE } from "./WATER_POLO_BALL_RULES_SOURCE";

/** The ball of the men's game: 0.68 to 0.71 m round, 400 to 450 g. */
export const WATER_POLO_BALL_BANDS: Readonly<
  Record<Exclude<AutoMovieArchetypeWaterPoloBall.Dimension, "wall">, IAutoMovieModelBand>
> = {
  circumference: AutoMovieArchetypeBand.metres(
    0.68,
    0.71,
    WATER_POLO_BALL_RULES_SOURCE,
  ),
  mass: AutoMovieArchetypeBand.of("kg", 0.4, 0.45, WATER_POLO_BALL_RULES_SOURCE),
};
