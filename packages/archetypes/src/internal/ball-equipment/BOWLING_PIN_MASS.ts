import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";

/** The regulation mass of a ten-pin bowling pin. */
export const BOWLING_PIN_MASS = AutoMovieArchetypeBand.of(
  "kg",
  54 * AutoMovieArchetypeUnits.OUNCE,
  58 * AutoMovieArchetypeUnits.OUNCE,
  "USBC Bowling Pin Measurements, 3 lb 6 oz to 3 lb 10 oz",
);
