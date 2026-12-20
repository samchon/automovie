import type { AutoMovieArchetypeCart } from "../../../models/vehicles/land/AutoMovieArchetypeCart";

/**
 * Author inputs for the test vehicles. The catalogue does not specify these
 * measurements. Model-specific entries complete only the named specimen.
 */
export const CART_INPUTS = {
  trolley: {
    length: 1.15,
    width: 0.61,
    handleHeight: 1,
    handleSpacing: 0.61,
    gripDiameter: 0.03,
    mass: 23,
  },
  wheelbarrow: { handleHeight: 0.62, handleSpacing: 0.59, gripDiameter: 0.038 },
  cart: {
    mass: 98, seatHeight: 1.2954, girth: 1.9, withersHeight: 1.6,
    saddleBehind: 0.45,
    terretX: 0.08,
    terretHeight: 1.54,
    tugHeight: 1.12,
    draftHeight: 1.016,
    buttockLength: 1.72,
    halfWidthPerGirth: 0.125735,
    lineGripHeight: 1.55,
    lineGripAhead: 0.35,
  },
  rickshaw: { mass: 50 },
  chariot: { withersHeight: 1.6 },
  wagon: {},
  limber: {},
  carriage: { mass: 500 },
} as const satisfies Record<AutoMovieArchetypeCart.Kind, Partial<AutoMovieArchetypeCart.IParams>>;

export const CART_SPECIMENS = {
  dennettGig: { track: 1.45 },
  edo90360001: { wheelDiameter: 1.07 },
  powerhouse245268: { wheelDiameter: 1.08 },
  peters: { wheelbase: 2.4 },
} as const;
