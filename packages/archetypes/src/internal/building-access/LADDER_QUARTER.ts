import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";

/**
 * The pitch of a ladder whose foot stands a quarter of its length from the
 * wall, degrees: the arccosine of one quarter.
 */
export const LADDER_QUARTER: number =
  Math.acos(0.25) / AutoMovieArchetypeUnits.DEGREE;
