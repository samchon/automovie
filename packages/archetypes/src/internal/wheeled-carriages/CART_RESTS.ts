import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";

/**
 * What each kind's tyres are made of: a wheelbarrow's pneumatic tyre of
 * rubber, a wagon's iron tyres, which rest on stone. The other kinds state no
 * material, so their friction is unknown.
 */
export const CART_RESTS: Readonly<Record<AutoMovieArchetypeCart.Kind, AutoMovieArchetypeCart.IRestsEntry>> = {
  trolley: {},
  wheelbarrow: { rests: "rubber" },
  cart: {},
  rickshaw: {},
  chariot: {},
  limber: {},
  wagon: { rests: "steel", ground: "stone" },
  carriage: {},
};
