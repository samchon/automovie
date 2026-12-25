import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeShield } from "../../models/weapons/AutoMovieArchetypeShield";

/** Each shield kind's read models whole. */
export const SHIELD_MODELS = {
  buckler: {
    a315: {
      diameter: 17.5 * AutoMovieArchetypeUnits.INCH,
      mass:
        3 * AutoMovieArchetypeUnits.POUND + 7 * AutoMovieArchetypeUnits.OUNCE,
    },
    a316: {
      diameter: 20.75 * AutoMovieArchetypeUnits.INCH,
      mass:
        3 * AutoMovieArchetypeUnits.POUND +
        13 * AutoMovieArchetypeUnits.OUNCE,
    },
  },
} satisfies Readonly<
  Partial<
    Record<
      AutoMovieArchetypeShield.Kind,
      Readonly<
        Record<
          string,
          Readonly<
            Partial<Record<AutoMovieArchetypeShield.Dimension, number>>
          >
        >
      >
    >
  >
>;
