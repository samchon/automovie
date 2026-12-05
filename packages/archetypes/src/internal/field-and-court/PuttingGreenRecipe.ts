import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";

/*
 * The recipe values AutoMovieArchetypePuttingGreen publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
/** The hole's diameter, metres: Rules of Golf definition of Hole, 4.25 in. */
const CUP_DIAMETER: number = 4.25 * AutoMovieArchetypeUnits.INCH;

/** The hole's depth, metres: Rules of Golf definition of Hole, at least 4 in. */
const CUP_DEPTH: number = 4 * AutoMovieArchetypeUnits.INCH;

export const PuttingGreenRecipe = {
  CUP_DIAMETER,
  CUP_DEPTH,
} as const;
