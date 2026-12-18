import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";

/**
 * The height at the withers the cargo saddle fits, metres: the middle of FM
 * 25-7's pack mule, "from 14 3/4 to 15 1/2 hands in height" (par. 5b, p. 4),
 * 59 to 62 in at four inches to the hand.
 */
export const EQUINE_PACK_MULE: number = ((59 +
  62) /
  2) *
  AutoMovieArchetypeUnits.INCH;
