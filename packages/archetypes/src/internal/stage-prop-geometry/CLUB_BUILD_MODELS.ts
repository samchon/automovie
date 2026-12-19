import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeClub } from "../../models/weapons/AutoMovieArchetypeClub";

/**
 * The retained measured profiles.
 */
export const CLUB_BUILD_MODELS: typeof AutoMovieArchetypeClub.MODELS = {
  bat: {
    s154: {
      length: 35.2 * AutoMovieArchetypeUnits.INCH,
      mass: 33.9 * AutoMovieArchetypeUnits.OUNCE,
    },
    s155: {
      length: 35.1 * AutoMovieArchetypeUnits.INCH,
      mass: 34 * AutoMovieArchetypeUnits.OUNCE,
    },
    t153: {
      length: 35.2 * AutoMovieArchetypeUnits.INCH,
      mass: 34 * AutoMovieArchetypeUnits.OUNCE,
    },
    t156: {
      length: 35.1 * AutoMovieArchetypeUnits.INCH,
      mass: 34.5 * AutoMovieArchetypeUnits.OUNCE,
    },
  },
  baton: {
    mp24: { length: 24 * AutoMovieArchetypeUnits.INCH },
    mp26: { length: 26 * AutoMovieArchetypeUnits.INCH },
  },
};
