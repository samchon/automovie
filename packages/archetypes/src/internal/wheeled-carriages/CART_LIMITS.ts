import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { CART_HARNESS_LIMITS } from "./CART_HARNESS_LIMITS";
import { CART_LENGTH_LIMIT } from "./CART_LENGTH_LIMIT";
import { CART_MASS_LIMIT } from "./CART_MASS_LIMIT";

/** What no source gives of each kind, so that its author states it. */
export const CART_LIMITS: Readonly<
  Record<
    AutoMovieArchetypeCart.Kind,
    NonNullable<IAutoMovieModelDraw<AutoMovieArchetypeCart.Dimension>["limits"]>
  >
> = {
  trolley: {},
  wheelbarrow: {},
  cart: {
    ...CART_HARNESS_LIMITS,
    seatHeight: CART_LENGTH_LIMIT,
    mass: CART_MASS_LIMIT,
    singleTreeAhead: {
      ...CART_LENGTH_LIMIT,
      minimum: "seatAhead",
      source: "The footboard runs from the seat's front edge to the single tree.",
    },
  },
  rickshaw: {
    mass: CART_MASS_LIMIT,
    seatHeight: CART_LENGTH_LIMIT,
    gripHeight: CART_LENGTH_LIMIT,
    gripLength: CART_LENGTH_LIMIT,
    shaftSpacing: CART_LENGTH_LIMIT,
  },
  chariot: { withersHeight: CART_LENGTH_LIMIT },
  limber: {},
  wagon: {},
  carriage: {
    mass: CART_MASS_LIMIT,
    poleLength: CART_LENGTH_LIMIT,
    floorHeight: CART_LENGTH_LIMIT,
    boxHeight: CART_LENGTH_LIMIT,
    seatHeight: {
      ...CART_LENGTH_LIMIT,
      minimum: "floorHeight",
      source: "The seat stands on the body's floor.",
    },
    doorWidth: CART_LENGTH_LIMIT,
    doorHeight: CART_LENGTH_LIMIT,
    lineGripHeight: CART_LENGTH_LIMIT,
    lineGripAhead: CART_LENGTH_LIMIT,
    lineGripSpacing: CART_LENGTH_LIMIT,
  },
};
