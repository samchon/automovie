import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import type { ICartDesign } from "./ICartDesign";

/** What each kind sounds of when it is struck. */
export const CART_ACOUSTICS: Readonly<
  Record<AutoMovieArchetypeCart.Kind, ICartDesign["acoustic"]>
> = {
  trolley: "metal",
  wheelbarrow: "metal",
  cart: "wood",
  rickshaw: "wood",
  chariot: "wood",
  limber: "wood",
  wagon: "wood",
  carriage: "wood",
};
