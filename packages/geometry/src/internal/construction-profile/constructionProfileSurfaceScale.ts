import type { AutoMovieVector2Tuple } from "@automovie/interface";

import type {
  IAutoMovieConstructionProfileSource,
} from "../../geometry/construction/IAutoMovieConstructionProfileSource";

/*
 * Actual affine clock scaling applies only to the corresponding derivative
 * order.
 */
export function constructionProfileSurfaceScale(
  value: IAutoMovieConstructionProfileSource.ILocalVector,
  factor: number,
): AutoMovieVector2Tuple {
  return [factor * value.u, factor * value.v];
}
