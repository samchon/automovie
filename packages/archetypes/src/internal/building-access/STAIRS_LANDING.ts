import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";

/**
 * The deepest landing the building code asks of a flight, metres.
 *
 * @reference International Building Code, 1011.6: a landing as deep as the
 *   stairway is wide or 48 in (1219 mm), whichever is less.
 */
export const STAIRS_LANDING: number = 48 * AutoMovieArchetypeUnits.INCH;
