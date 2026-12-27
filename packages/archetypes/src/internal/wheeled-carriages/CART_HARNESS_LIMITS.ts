import type {
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { CART_ANIMAL_POINTS } from "./CART_ANIMAL_POINTS";
import { CART_LENGTH_LIMIT } from "./CART_LENGTH_LIMIT";

/**
 * What fits a pair of shafts to one animal: the points of its harness, and where the
 * driver holds the lines and the single tree lies, which the author measures.
 */
export const CART_HARNESS_LIMITS: NonNullable<
  IAutoMovieModelDraw<AutoMovieArchetypeCart.Dimension>["limits"]
> = {
  ...Object.fromEntries(
    CART_ANIMAL_POINTS.harness.map(({ dimension, sites, axis }) => {
      const limit: IAutoMovieModelLimit<AutoMovieArchetypeCart.Dimension> = {
        required: true,
        // A place along the animal may lie on either side of its origin.
        ...(axis === "z" ? { minimum: null } : { minimum: 0, open: "minimum" }),
        maximum: null,
        unit: "m",
        source: `the site \`${sites[0]}\` of the animal's harness.`,
      };
      return [dimension, limit] as const;
    }),
  ),
  lineGripHeight: CART_LENGTH_LIMIT,
  lineGripAhead: CART_LENGTH_LIMIT,
  singleTreeAhead: CART_LENGTH_LIMIT,
};
