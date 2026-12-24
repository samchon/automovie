import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";

/** Whether a carrier is towed by what goes ahead of it, and what it sounds of. */
interface ICartWay {
  towed: boolean;
  acoustic: "metal" | "wood";
}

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
