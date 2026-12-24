import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";

/** Each kind's model name. */
export const CART_NAMES: Readonly<Record<AutoMovieArchetypeCart.Kind, string>> = {
  trolley: "shopping trolley",
  wheelbarrow: "wheelbarrow",
  cart: "two-wheeled cart",
  rickshaw: "rickshaw",
  chariot: "chariot",
  limber: "limber",
  wagon: "wagon",
  carriage: "brougham",
};
