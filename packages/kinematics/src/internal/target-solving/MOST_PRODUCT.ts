import { AutoMovieGeometryMath } from "@automovie/geometry";

import { EASED_PRODUCT } from "./EASED_PRODUCT";

/** The product from which a movement that rises and falls once cannot arrive any more, less a rounding. */
export const MOST_PRODUCT: number = EASED_PRODUCT *
  (1 -
  AutoMovieGeometryMath.pow(2, -20));
