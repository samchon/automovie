import type { AutoMovieArchetypeCart } from "../../../models/vehicles/land/AutoMovieArchetypeCart";

/** The color of each kind of surface of a carrier, `#rrggbb`. */
export type CartPaint = Readonly<Record<AutoMovieArchetypeCart.Colored, string>>;
