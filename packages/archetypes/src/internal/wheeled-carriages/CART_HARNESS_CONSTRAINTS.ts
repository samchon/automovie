import type { IAutoMovieModelConstraint } from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";

/** The most by which rounding parts a length from the sum that it was calculated by, metres. */
const ROUNDING: number = 1e-9;

/** The row that fits shafts to a horse. It speaks when an author states both of its sides. */
export const CART_HARNESS_CONSTRAINTS: readonly IAutoMovieModelConstraint<AutoMovieArchetypeCart.Dimension>[] = [
  {
    terms: { shaftLength: 1, buttockLength: -1, clearance: -1 },
    minimum: -ROUNDING,
    maximum: ROUNDING,
    reason: "The shafts are as long as the horse to its buttock and the clearance behind it.",
  },
];
