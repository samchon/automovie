import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeCue } from "../../models/sport/equipment/AutoMovieArchetypeCue";

/** Each cue shaft's tip diameter, metres. */
export const CUE_SHAFTS: Readonly<Record<AutoMovieArchetypeCue.Shaft, Readonly<{ tip: number }>>> = {
  "11.5mm": { tip: 11.5 * AutoMovieArchetypeUnits.MILLIMETRE },
  "12mm": { tip: 12 * AutoMovieArchetypeUnits.MILLIMETRE },
  "12.5mm": { tip: 12.5 * AutoMovieArchetypeUnits.MILLIMETRE },
  "13mm": { tip: 13 * AutoMovieArchetypeUnits.MILLIMETRE },
};
