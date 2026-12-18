import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";

/**
 * Where the loose cartridges stand in a cartridge box, metres from its middle:
 * `rows` along the box in filling order and `columns` across it.
 *
 * Read at the 1841 Ordnance Manual: the box holds two tins end to end, each
 * with two upper parts 2.7 in deep, one 2 x 1.35 in for 6 cartridges and one
 * 1.35 in square for 4. The rows are the arrangement that fills each part's
 * read size with its read count, three rows of two and two of two.
 */
export const CARTRIDGE_BOX_PLACES = {
  rows: [
    (-3.35 + 1 / 3) * AutoMovieArchetypeUnits.INCH,
    (-3.35 + 1) * AutoMovieArchetypeUnits.INCH,
    (-3.35 + 5 / 3) * AutoMovieArchetypeUnits.INCH,
    (-1.35 + 0.3375) * AutoMovieArchetypeUnits.INCH,
    (-1.35 + 1.0125) * AutoMovieArchetypeUnits.INCH,
    (1 / 3) * AutoMovieArchetypeUnits.INCH,
    AutoMovieArchetypeUnits.INCH,
    (5 / 3) * AutoMovieArchetypeUnits.INCH,
    (2 + 0.3375) * AutoMovieArchetypeUnits.INCH,
    (2 + 1.0125) * AutoMovieArchetypeUnits.INCH,
  ],
  columns: [
    -0.3375 * AutoMovieArchetypeUnits.INCH,
    0.3375 * AutoMovieArchetypeUnits.INCH,
  ],
} as const;
