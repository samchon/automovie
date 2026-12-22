import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";

/**
 * Pocket mouths at the lower end of WPA 9, metres: `corner` from cushion to
 * cushion across a corner, 4.5 in, and `side` along the long rail, 5 in.
 */
export const CUE_TABLE_MOUTH = {
  corner: 4.5 * AutoMovieArchetypeUnits.INCH,
  side: 5 * AutoMovieArchetypeUnits.INCH,
} as const;
