import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";

const { INCH, POUND } = AutoMovieArchetypeUnits;

/** Griffiths' hundredweight, kilograms. */
const CWT: number = 112 * POUND;

/**
 * The read figures of the guns that have no table of their own, metres and kilograms.
 *
 * `piece` is what the tube weighs, and `carriage` its carriage or bed. The bands and the
 * models of the cannon name their sources.
 */
export const CANNON_FIGURES = {
  navalGun: {
    length: 114 * INCH,
    bore: 6.41 * INCH,
    piece: 56 * CWT,
    carriage: 13.75 * CWT,
  },
  siege10: { piece: 1852 * POUND, carriage: 1830 * POUND },
  coehorn24: { piece: 164 * POUND, carriage: 132 * POUND },
  swivelGun: { bore: 2.25 * INCH },
} as const;
