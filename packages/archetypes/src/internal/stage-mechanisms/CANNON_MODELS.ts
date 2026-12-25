import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeCannon } from "../../models/weapons/AutoMovieArchetypeCannon";

/**
 * Each cannon kind's read models whole: the 10-inch siege mortar and the
 * Coehorn, each mass the mortar's with its bed's (the 1861 Ordnance Manual,
 * pp. 21 and 77). The guns have none.
 */
export const CANNON_MODELS = {
  mortar: {
    siege10: {
      bore: 10 * AutoMovieArchetypeUnits.INCH,
      length: 28 * AutoMovieArchetypeUnits.INCH,
      bedLength: 51.8 * AutoMovieArchetypeUnits.INCH,
      bedWidth: 40 * AutoMovieArchetypeUnits.INCH,
      mass: (1852 + 1830) * AutoMovieArchetypeUnits.POUND,
    },
    coehorn24: {
      bore: 5.82 * AutoMovieArchetypeUnits.INCH,
      length: 16.32 * AutoMovieArchetypeUnits.INCH,
      bedLength: 31 * AutoMovieArchetypeUnits.INCH,
      bedWidth: 15 * AutoMovieArchetypeUnits.INCH,
      mass: (164 + 132) * AutoMovieArchetypeUnits.POUND,
    },
  },
} satisfies Readonly<
  Partial<
    Record<
      AutoMovieArchetypeCannon.Kind,
      Readonly<
        Record<
          string,
          Readonly<
            Partial<Record<AutoMovieArchetypeCannon.Dimension, number>>
          >
        >
      >
    >
  >
>;
