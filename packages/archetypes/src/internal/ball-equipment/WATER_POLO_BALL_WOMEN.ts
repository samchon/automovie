import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { WATER_POLO_BALL_BANDS } from "./WATER_POLO_BALL_BANDS";
import { WATER_POLO_BALL_RULES_SOURCE } from "./WATER_POLO_BALL_RULES_SOURCE";

/** The ball of the women's game: 0.65 to 0.67 m round, and as heavy as the men's. */
export const WATER_POLO_BALL_WOMEN: typeof WATER_POLO_BALL_BANDS = {
  circumference: AutoMovieArchetypeBand.metres(
    0.65,
    0.67,
    WATER_POLO_BALL_RULES_SOURCE,
  ),
  mass: WATER_POLO_BALL_BANDS.mass,
};
