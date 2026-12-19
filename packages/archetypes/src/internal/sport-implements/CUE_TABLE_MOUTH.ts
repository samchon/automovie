import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";

/**
 * Pocket openings at the lower end of WPA 9, metres: `setback`, how far each
 * cushion stops short of a corner, which leaves a mouth of 4.5 in across it;
 * `side`, a side pocket's mouth, 5 in.
 */
export const CUE_TABLE_MOUTH = {
  setback: 3.181980515339464 * AutoMovieArchetypeUnits.INCH,
  side: 5 * AutoMovieArchetypeUnits.INCH,
} as const;
