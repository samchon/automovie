import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { kindsOf } from "../authored-measures/kindsOf";

/** Every kind, for a caller that reads one at run time. */
export const CART_KINDS: readonly AutoMovieArchetypeCart.Kind[] = kindsOf<AutoMovieArchetypeCart.Kind>(
  {
    trolley: true,
    wheelbarrow: true,
    cart: true,
    rickshaw: true,
    chariot: true,
    limber: true,
    wagon: true,
    carriage: true,
  },
);
