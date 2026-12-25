import type { IAutoMovieModelLimit } from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";

/** A length that the author states, above zero. */
export const CART_LENGTH_LIMIT: Readonly<
  IAutoMovieModelLimit<AutoMovieArchetypeCart.Dimension>
> = {
  required: true,
  minimum: 0,
  open: "minimum",
  maximum: null,
  unit: "m",
  source: "Measure the carrier or its fitted equipment in metres.",
};
