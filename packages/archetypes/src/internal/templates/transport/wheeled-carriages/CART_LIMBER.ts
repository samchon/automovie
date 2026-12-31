import { AutoMovieArchetypeUnits } from "../../../../primitives/physics/AutoMovieArchetypeUnits";
import type { ICartLimber } from "./ICartLimber";

/**
 * A limber's frame, measured and derived from The Ordnance Manual (1861), pp.
 * 74 and 77.
 */
export const CART_LIMBER: Readonly<ICartLimber> = {
  rear: (28.5 - 11.88) * AutoMovieArchetypeUnits.INCH,
  chest: {
    length: 40 * AutoMovieArchetypeUnits.INCH,
    width: 18 * AutoMovieArchetypeUnits.INCH,
    depth: 14.75 * AutoMovieArchetypeUnits.INCH,
  },
  board: 0.025,
  pintle: 28.5 * AutoMovieArchetypeUnits.INCH,
};
