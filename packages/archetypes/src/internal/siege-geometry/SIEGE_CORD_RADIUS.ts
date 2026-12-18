import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";

/**
 * The sling cord's radius, metres: Tarver's 5/8-inch manila sling rope (1995,
 * p.155,
 * https://uccshes.wordpress.com/wp-content/uploads/2012/09/reconstruction-of-a-traction-trebuchet.pdf),
 * taken for both kinds.
 */
export const SIEGE_CORD_RADIUS: number =
  ((5 / 8) * AutoMovieArchetypeUnits.INCH) / 2;
