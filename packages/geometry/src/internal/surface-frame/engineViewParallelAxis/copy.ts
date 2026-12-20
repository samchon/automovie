import type { IAutoMovieConstructionParallelAxis } from "@automovie/interface";

import { AutoMovieGeometryViewOutline } from "../../../geometry/surface/AutoMovieGeometryViewOutline";

/**
 * Copy one source declaration without converting its metres.
 *
 * Every knot list, parameter record and basis is copied, so callers cannot
 * mutate retained metadata.
 */
export function copy(
  declaration: IAutoMovieConstructionParallelAxis,
): IAutoMovieConstructionParallelAxis {
  return {
    type: "parallel",
    origin: {
      x: AutoMovieGeometryViewOutline.scale(declaration.origin.x, 1, 1),
      y: AutoMovieGeometryViewOutline.scale(declaration.origin.y, 1, 1),
      z: AutoMovieGeometryViewOutline.scale(declaration.origin.z, 1, 1),
    },
    u: { ...declaration.u },
    v: { ...declaration.v },
  };
}
