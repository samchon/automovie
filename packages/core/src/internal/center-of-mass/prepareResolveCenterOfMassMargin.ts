import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { prepareHullMargin } from "./prepareHullMargin";

const prepareConvexHull2D = AutoMovieGeometryMath.prepareConvexHull2D;

export function prepareResolveCenterOfMassMargin(
  support: readonly IAutoMovieVector3[],
): (point: IAutoMovieVector3) => number {
  if (support.length === 0)
    throw new Error("The margin of stability needs a support point");
  return prepareHullMargin(prepareConvexHull2D()(support));
}
