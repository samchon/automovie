import type { IAutoMovieModelConstraint } from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { CART_ROUNDING } from "./CART_ROUNDING";

/**
 * The rows that fit shafts to an animal. The first speaks when an author states both of
 * its sides, the second when read shafts are too short: `clearance` is then the gap.
 */
export const CART_HARNESS_CONSTRAINTS: readonly IAutoMovieModelConstraint<AutoMovieArchetypeCart.Dimension>[] = [
  {
    terms: { shaftLength: 1, withersAhead: -1, buttockAhead: 1, clearance: -1 },
    minimum: -CART_ROUNDING,
    maximum: CART_ROUNDING,
    reason: "The shafts are as long as the animal to its buttock and the clearance behind it.",
  },
  {
    terms: { clearance: 1 },
    minimum: 0,
    reason: "The shafts reach back past the animal's buttock.",
  },
  {
    terms: { withersAhead: 1, tugAhead: -1 },
    minimum: 0,
    open: "minimum",
    reason: "The tugs hang behind the animal's withers.",
  },
  {
    terms: { tugAhead: 1, buttockAhead: -1 },
    minimum: 0,
    open: "minimum",
    reason: "The tugs hang ahead of the animal's buttock.",
  },
];
