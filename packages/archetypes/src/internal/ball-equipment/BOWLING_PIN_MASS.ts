import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";

/** The regulation mass of a ten-pin bowling pin. */
export const BOWLING_PIN_MASS = AutoMovieArchetypeBand.of(
  "kg",
  54 * AutoMovieArchetypeUnits.OUNCE,
  58 * AutoMovieArchetypeUnits.OUNCE,
  {
    type: "document",
    title: "USBC Equipment Specifications and Certifications Manual",
    place: "bowling pin measurements",
    reads: "3 lb 6 oz to 3 lb 10 oz",
  },
);
