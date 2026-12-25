import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";

/**
 * Sizes of carts that a source gives by themselves, metres.
 *
 * - `grip`: a wheelbarrow handgrip's length, the 130 mm of the Matador M-130-L4 data sheet.
 * - `line`, `lineLength`: the width of a single horse's driving line, 3/4 in leather reins, and its
 *   length from the bit, the 14 ft of stock horse lines (Harness Stuff).
 * - `rickshawSeat`, `rickshawFootboard`: the seat's width, 21 in, and from the seat to the
 *   footboard's front, 23 in: the Hong Kong public rickshaw rules of 1882.
 */
export const CART_READINGS = {
  grip: 0.13,
  line: (3 / 4) * AutoMovieArchetypeUnits.INCH,
  lineLength: 14 * AutoMovieArchetypeUnits.FOOT,
  rickshawSeat: 21 * AutoMovieArchetypeUnits.INCH,
  rickshawFootboard: 23 * AutoMovieArchetypeUnits.INCH,
} as const;
