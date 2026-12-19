import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeVaultingPole } from "../../models/sport/equipment/AutoMovieArchetypeVaultingPole";

/** Each read pole series' length, metres, and its rating, kilograms, where read. */
export const VAULTING_POLE_SERIES: Readonly<
  Record<AutoMovieArchetypeVaultingPole.Series, Readonly<{ length: number; rating?: number }>>
> = {
  "235": {
    length: 7 * AutoMovieArchetypeUnits.FOOT + 8 * AutoMovieArchetypeUnits.INCH,
  },
  "305": {
    length: 10 * AutoMovieArchetypeUnits.FOOT,
    rating: 90 * AutoMovieArchetypeUnits.POUND,
  },
  "520": {
    length: 17 * AutoMovieArchetypeUnits.FOOT + AutoMovieArchetypeUnits.INCH,
  },
};
