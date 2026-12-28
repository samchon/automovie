import type { AutoMovieArchetypeCart as Cart } from "../../../models/vehicles/land/AutoMovieArchetypeCart";

/** The color of each kind of surface of a carrier, `#rrggbb`. */
export type CartPaint = Readonly<Record<Cart.Colored, string>>;
