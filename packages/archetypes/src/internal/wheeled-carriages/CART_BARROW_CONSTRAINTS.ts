import type { IAutoMovieModelConstraint } from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";

/** What a wheelbarrow's frame needs to stand on its legs. */
export const CART_BARROW_CONSTRAINTS: readonly IAutoMovieModelConstraint<AutoMovieArchetypeCart.Dimension>[] = [
  {
    terms: { trayHeight: 1, frameTube: -1 },
    minimum: 0,
    reason: "The tray lies on the frame, above the ground.",
  },
];
