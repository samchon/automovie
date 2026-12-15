import { AutoMovieCoreMotionChain } from "@automovie/core";

import type { AutoMovieMotionSnake } from "../../../primitives/entity/animal/AutoMovieMotionSnake";

/**
 * Prepare a fixed-head serpenoid wave in the XZ plane.
 *
 * @see {@link AutoMovieMotionSnake.serpentine} for units and frames.
 * @see {@link https://doi.org/10.1186/s40638-014-0003-6 | Hirose's serpenoid curve in Rezapour et al. (2014), equations 43–44}
 */
export function serpentine(
  props: AutoMovieMotionSnake.ISerpentine,
): ReturnType<typeof AutoMovieCoreMotionChain.wave> {
  return AutoMovieCoreMotionChain.wave({
    ...props,
    type: "serpenoid",
    plane: { x: 1, y: 0, z: 0 },
  });
}
