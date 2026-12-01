import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";

/*
 * The recipe values AutoMovieArchetypePuttingGreen publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace PuttingGreenRecipe {
  /* The hole's diameter, metres: Rules of Golf definition of Hole, 4.25 in. */
  export const CUP_DIAMETER: number = 4.25 * AutoMovieArchetypeUnits.INCH;

  /* The hole's depth, metres: Rules of Golf definition of Hole, at least 4 in. */
  export const CUP_DEPTH: number = 4 * AutoMovieArchetypeUnits.INCH;
}
