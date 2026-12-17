import type { IAutoMovieVector3 } from "@automovie/interface";

import { preparePhysicalPropSlideVector } from "./preparePhysicalPropSlideVector";

/**
 * The place of a packed place and velocity.
 */
export const placePhysicalPropSlide: (
  values: readonly number[],
) => IAutoMovieVector3 =
  preparePhysicalPropSlideVector(0);
