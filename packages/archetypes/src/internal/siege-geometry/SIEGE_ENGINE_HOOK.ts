import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";

/**
 * The prong a hung sling slips off, where its author measures none: 8 in long,
 * the length Tarver came to prefer, and bent 35 degrees from the arm, the middle
 * of the 30 to 40 degrees with which his engine worked (The Traction Trebuchet,
 * Technology and Culture 36/1, 1995, pp. 154-155,
 * https://uccshes.wordpress.com/wp-content/uploads/2012/09/reconstruction-of-a-traction-trebuchet.pdf).
 */
export const SIEGE_ENGINE_HOOK = {
  hookLength: 8 * AutoMovieArchetypeUnits.INCH,
  hookAngle: 35,
} as const;
