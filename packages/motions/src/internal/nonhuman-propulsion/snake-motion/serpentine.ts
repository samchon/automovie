import { AutoMovieEngineMotionChain } from "@automovie/engine";

import type { AutoMovieMotionSnake } from "../../../entity/AutoMovieMotionSnake";

/**
 * Prepare a fixed-head serpenoid wave in the XZ plane.
 *
 * @see {@link AutoMovieMotionSnake.serpentine} for units and frames.
 * @see {@link https://doi.org/10.1186/s40638-014-0003-6 | Hirose's serpenoid curve in Rezapour et al. (2014), equations 43–44}
 */
export function serpentine(
  props: AutoMovieMotionSnake.ISerpentine,
): ReturnType<typeof AutoMovieEngineMotionChain.wave> {
  return AutoMovieEngineMotionChain.wave({
    ...props,
    type: "serpenoid",
    plane: { x: 1, y: 0, z: 0 },
  });
}
