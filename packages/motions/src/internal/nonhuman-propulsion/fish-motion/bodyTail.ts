import { AutoMovieCoreMotionChain } from "@automovie/core";

import type { AutoMovieMotionFish } from "../../../primitives/entity/aquatic/AutoMovieMotionFish";

/**
 * Prepare a transverse body wave in the XZ plane.
 *
 * @see {@link AutoMovieMotionFish.bodyTail} for the authored envelope and frames.
 * @see {@link https://doi.org/10.1109/48.757275 | Sfakiotakis et al., body-and-tail and paired-fin modes}
 * @see {@link https://doi.org/10.1186/s40638-014-0015-2 | Chowdhury et al., body-wave envelope}
 */
export function bodyTail(
  props: AutoMovieMotionFish.IBodyTail,
): ReturnType<typeof AutoMovieCoreMotionChain.wave> {
  return AutoMovieCoreMotionChain.wave({
    ...props,
    type: "transverse",
    plane: { x: 1, y: 0, z: 0 },
  });
}
