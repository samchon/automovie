import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeHolster } from "../../models/weapons/AutoMovieArchetypeHolster";

/**
 * The upper parts of the two tins that hold the loose cartridges of a cartridge
 * box, in filling order: where each starts along the box, metres from its
 * middle, how long it is and how many rows of two stand in it. `column` is how
 * far each cartridge of a row stands from the middle of the tin's width,
 * `across` that width, `along` the tins' length together and `deep` the upper
 * parts' depth below the box's top.
 *
 * Read at the 1841 Ordnance Manual: the box holds two tins end to end, each
 * with two upper parts 2.7 in deep, one 2 x 1.35 in for 6 cartridges and one
 * 1.35 in square for 4. The read counts fill the read sizes as three rows of two
 * and two of two.
 */
export const CARTRIDGE_BOX_PLACES: AutoMovieArchetypeHolster.ITins = {
  tins: [
    {
      start: -3.35 * AutoMovieArchetypeUnits.INCH,
      length: 2 * AutoMovieArchetypeUnits.INCH,
      rows: 3,
    },
    {
      start: -1.35 * AutoMovieArchetypeUnits.INCH,
      length: 1.35 * AutoMovieArchetypeUnits.INCH,
      rows: 2,
    },
    { start: 0, length: 2 * AutoMovieArchetypeUnits.INCH, rows: 3 },
    {
      start: 2 * AutoMovieArchetypeUnits.INCH,
      length: 1.35 * AutoMovieArchetypeUnits.INCH,
      rows: 2,
    },
  ],
  column: (1.35 / 4) * AutoMovieArchetypeUnits.INCH,
  across: 1.35 * AutoMovieArchetypeUnits.INCH,
  along: 6.7 * AutoMovieArchetypeUnits.INCH,
  deep: 2.7 * AutoMovieArchetypeUnits.INCH,
};
