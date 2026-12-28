import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";

/**
 * The stick of an author who states no other, metres.
 *
 * @reference [Vic Firth, American Classic 5A](https://vicfirth.com/products/american-classicr-5a-doubleglaze-double-coat-of-lacquer-finish):
 *   the overall length, 16 in, and the shaft's diameter, 0.565 in.
 */
export const DRUMSTICK_5A = {
  length: 16 * AutoMovieArchetypeUnits.INCH,
  diameter: 0.565 * AutoMovieArchetypeUnits.INCH,
} as const;
