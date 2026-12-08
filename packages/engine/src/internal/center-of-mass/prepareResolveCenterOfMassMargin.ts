import type { IAutoMovieVector3 } from "@automovie/interface";

import { prepareConvexHull2D } from "../convex-hull/hullQueries";
import { prepareHullMargin } from "./prepareHullMargin";

export function prepareResolveCenterOfMassMargin(
  support: readonly IAutoMovieVector3[],
): (point: IAutoMovieVector3) => number {
  if (support.length === 0)
    throw new Error("The margin of stability needs a support point");
  return prepareHullMargin(prepareConvexHull2D()(support));
}
