import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeCue } from "../../models/sport/equipment/AutoMovieArchetypeCue";

/** Each cue butt size's diameter at the butt, metres. */
export const CUE_BUTTS: Readonly<Record<AutoMovieArchetypeCue.Butt, Readonly<{ butt: number }>>> = {
  standard: { butt: 1.25 * AutoMovieArchetypeUnits.INCH },
  skinny: { butt: 1.205 * AutoMovieArchetypeUnits.INCH },
  average: { butt: 1.295 * AutoMovieArchetypeUnits.INCH },
};
