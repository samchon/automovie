import type { IAutoMovieConstructionParallelAxis } from "@automovie/interface";

import { scaleOrigin } from "./scaleOrigin";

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
    origin: scaleOrigin(declaration.origin, 1),
    u: { ...declaration.u },
    v: { ...declaration.v },
  };
}
