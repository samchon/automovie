import type { IAutoMovieModelProducts } from "@automovie/interface";

import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";

/** The declared middle direction along the second swing axis of the ball. */
export function middleProjection(
  side: IAutoMovieModelProducts.IAxis,
  middle: IAutoMovieModelProducts.IAxis,
  twist: IAutoMovieModelProducts.IAxis,
): number {
  return AutoMovieGeometryVector3.dot(
    middle.direction,
    AutoMovieGeometryVector3.cross(twist.direction, side.direction),
  );
}
