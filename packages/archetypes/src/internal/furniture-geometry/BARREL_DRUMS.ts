import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeBarrel } from "../../models/furniture/AutoMovieArchetypeBarrel";

/**
 * Paired heights and masses from DWG20459 and DWG20443.
 */
export const BARREL_DRUMS = {
  steelDrum: {
    DWG20459: {
      height: 34.75 * AutoMovieArchetypeUnits.INCH,
      mass: 38.4 * AutoMovieArchetypeUnits.POUND,
    },
    DWG20443: {
      height: 35.25 * AutoMovieArchetypeUnits.INCH,
      mass: 43 * AutoMovieArchetypeUnits.POUND,
    },
  },
} satisfies Readonly<
  Partial<
    Record<
      AutoMovieArchetypeBarrel.Kind,
      Readonly<
        Record<string, Readonly<Partial<Record<AutoMovieArchetypeBarrel.Dimension, number>>>>
      >
    >
  >
>;
