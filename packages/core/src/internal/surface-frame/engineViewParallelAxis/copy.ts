import type { IAutoMovieConstructionParallelAxis } from "@automovie/interface";

import { AutoMovieCoreViewOutline } from "../../../geometry/surface/AutoMovieCoreViewOutline";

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
      x: AutoMovieCoreViewOutline.scale(declaration.origin.x, 1, 1),
      y: AutoMovieCoreViewOutline.scale(declaration.origin.y, 1, 1),
      z: AutoMovieCoreViewOutline.scale(declaration.origin.z, 1, 1),
    },
    u: { ...declaration.u },
    v: { ...declaration.v },
  };
}
