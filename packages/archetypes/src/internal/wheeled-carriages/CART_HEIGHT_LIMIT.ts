import type { IAutoMovieModelLimit } from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";

/**
 * The height at the withers of the animal before a cart that is made for no range of
 * them. No part follows from it, so an animal without one draws the cart too.
 */
export const CART_HEIGHT_LIMIT: Readonly<
  IAutoMovieModelLimit<AutoMovieArchetypeCart.Dimension>
> = {
  minimum: 0,
  open: "minimum",
  maximum: null,
  unit: "m",
  source: "The animal has a height.",
};
