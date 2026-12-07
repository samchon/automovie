import type { IAutoMovieConstructionParallelAxis } from "@automovie/interface";

import { AutoMovieEngineViewOutline } from "../../../geometry/AutoMovieEngineViewOutline";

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
      x: AutoMovieEngineViewOutline.scale(declaration.origin.x, 1, 1),
      y: AutoMovieEngineViewOutline.scale(declaration.origin.y, 1, 1),
      z: AutoMovieEngineViewOutline.scale(declaration.origin.z, 1, 1),
    },
    u: { ...declaration.u },
    v: { ...declaration.v },
  };
}
