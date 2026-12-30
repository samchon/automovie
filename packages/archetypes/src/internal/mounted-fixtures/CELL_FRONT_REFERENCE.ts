import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";

/** Reference cell opening in metres and mass per upright in kilograms. */
export const CELL_FRONT_REFERENCE = {
  width: 2 * AutoMovieArchetypeUnits.FOOT + 4 * AutoMovieArchetypeUnits.INCH,
  mass: 7.5,
} as const;
