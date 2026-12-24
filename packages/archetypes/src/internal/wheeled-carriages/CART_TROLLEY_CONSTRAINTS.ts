import type { IAutoMovieModelConstraint } from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";

/** The rows that couple the basket, the chassis and the castors of a trolley. */
export const CART_TROLLEY_CONSTRAINTS: readonly IAutoMovieModelConstraint<AutoMovieArchetypeCart.Dimension>[] = [
  {
    terms: { castorRise: 1, castorLeg: -1 },
    minimum: 0,
    reason: "A castor's crown stands over its wheel, half a fork leg clear of it.",
  },
  {
    terms: {
      handleHeight: 1, gripDiameter: -0.5, rimDrop: -1, basketDepth: -1,
      wheelDiameter: -1, castorRise: -1, frameTube: -1,
    },
    minimum: 0,
    reason: "The basket hangs between the push bar and the chassis.",
  },
  {
    terms: { length: 1, rearGap: -1, castorSetback: -2 },
    minimum: 0,
    reason: "The front castors stand ahead of the rear ones.",
  },
];
