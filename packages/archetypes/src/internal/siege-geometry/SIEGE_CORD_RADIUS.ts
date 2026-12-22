import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";

/**
 * Radius of a siege engine's sling cord, metres.
 *
 * @reference Tarver 1995, The Traction Trebuchet, Technology and Culture 36(1),
 *   p. 155,
 *   https://uccshes.wordpress.com/wp-content/uploads/2012/09/reconstruction-of-a-traction-trebuchet.pdf:
 *   the sling's 5/8 in manila rope, taken for a counterweight engine too.
 */
export const SIEGE_CORD_RADIUS: number =
  ((5 / 8) * AutoMovieArchetypeUnits.INCH) / 2;
