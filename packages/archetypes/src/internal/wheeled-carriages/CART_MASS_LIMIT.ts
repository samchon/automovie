import type { IAutoMovieModelLimit } from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { CART_LENGTH_LIMIT } from "./CART_LENGTH_LIMIT";

/** The empty carrier's mass, which the author states, above zero. */
export const CART_MASS_LIMIT: Readonly<
  IAutoMovieModelLimit<AutoMovieArchetypeCart.Dimension>
> = {
  ...CART_LENGTH_LIMIT,
  unit: "kg",
  source: "Weigh the empty carrier in kilograms.",
};
