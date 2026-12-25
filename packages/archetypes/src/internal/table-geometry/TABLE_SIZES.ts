import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeTable } from "../../models/furniture/AutoMovieArchetypeTable";

/**
 * Each kind's listed sizes, each with the dimension it
 * fixes, metres; a kind not listed has none.
 */
export const TABLE_SIZES = {
  serviceCounter: {
    length30: { length: 30 * AutoMovieArchetypeUnits.INCH },
    length36: { length: 36 * AutoMovieArchetypeUnits.INCH },
    length50: { length: 50 * AutoMovieArchetypeUnits.INCH },
  },
  pupilDesk: {
    height19: { height: 19 * AutoMovieArchetypeUnits.INCH },
    height20: { height: 20 * AutoMovieArchetypeUnits.INCH },
    height21: { height: 21 * AutoMovieArchetypeUnits.INCH },
    height22: { height: 22 * AutoMovieArchetypeUnits.INCH },
    height23: { height: 23 * AutoMovieArchetypeUnits.INCH },
    height24: { height: 24 * AutoMovieArchetypeUnits.INCH },
    height25: { height: 25 * AutoMovieArchetypeUnits.INCH },
    height26: { height: 26 * AutoMovieArchetypeUnits.INCH },
    height27: { height: 27 * AutoMovieArchetypeUnits.INCH },
    height28: { height: 28 * AutoMovieArchetypeUnits.INCH },
    height29: { height: 29 * AutoMovieArchetypeUnits.INCH },
    height30: { height: 30 * AutoMovieArchetypeUnits.INCH },
    height31: { height: 31 * AutoMovieArchetypeUnits.INCH },
  },
} satisfies Readonly<
  Partial<
    Record<
      AutoMovieArchetypeTable.Kind,
      Readonly<
        Record<
          string,
          Readonly<Partial<Record<AutoMovieArchetypeTable.Dimension, number>>>
        >
      >
    >
  >
>;
