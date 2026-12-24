import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import type { ICartWay } from "./ICartWay";

/** A person walks behind the first two and pushes them; the others are towed. */
export const CART_WAYS: Readonly<Record<AutoMovieArchetypeCart.Kind, ICartWay>> = {
  trolley: { towed: false, acoustic: "metal" },
  wheelbarrow: { towed: false, acoustic: "metal" },
  cart: { towed: true, acoustic: "wood" },
  rickshaw: { towed: true, acoustic: "wood" },
  chariot: { towed: true, acoustic: "wood" },
  limber: { towed: true, acoustic: "wood" },
  wagon: { towed: true, acoustic: "wood" },
  carriage: { towed: true, acoustic: "wood" },
};
