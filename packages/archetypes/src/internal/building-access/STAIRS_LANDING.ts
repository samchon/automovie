import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";

/**
 * The deepest landing the building code asks of a flight, metres.
 *
 * @reference IBC 2021, read in its Illinois adoption, 1011.6: a depth "equal to
 *   the width of the stairway or 48 inches (1219 mm), whichever is less",
 *   https://up.codes/viewer/illinois/ibc-2021/chapter/10/means-of-egress
 */
export const STAIRS_LANDING: number = 48 * AutoMovieArchetypeUnits.INCH;
