import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";

/**
 * The deepest landing the building code asks of a flight, metres.
 *
 * @reference [IBC 2021 1011.6 (Illinois adoption)](https://up.codes/viewer/illinois/ibc-2021/chapter/10/means-of-egress):
 *   a landing depth equal to the width of the stairway or 48 inches (1219 mm),
 *   whichever is less.
 */
export const STAIRS_LANDING: number = 48 * AutoMovieArchetypeUnits.INCH;
