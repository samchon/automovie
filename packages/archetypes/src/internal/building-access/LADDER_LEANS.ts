import type { AutoMovieArchetypeLadder } from "../../models/architecture/structure/AutoMovieArchetypeLadder";

/**
 * How far the foot of each kind stands from the wall, a share of the working length.
 *
 * @reference [29 CFR 1926.1053(b)(5)(i)](https://www.osha.gov/laws-regs/regulations/standardnumber/1926/1926.1053):
 *   one quarter of the working length for a ladder that leans.
 */
export const LADDER_LEANS: Readonly<Record<AutoMovieArchetypeLadder.Kind, number>> = {
  fixed: 0,
  leaning: 0.25,
};
