import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeClub } from "../../models/weapons/AutoMovieArchetypeClub";

/**
 * The length and weight of the four measured bats and the lengths of the two
 * batons, by the sources that `AutoMovieArchetypeClub.MODELS` names.
 */
export const CLUB_BUILD_MODELS = {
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
} satisfies Readonly<
  Record<
    AutoMovieArchetypeClub.Kind,
    Readonly<
      Record<
        string,
        Readonly<Partial<Record<AutoMovieArchetypeClub.Dimension, number>>>
      >
    >
  >
>;
