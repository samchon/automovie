import { AutoMovieEngineMotionChain } from "@automovie/engine";

import type { AutoMovieMotionInvertebrate } from "../../../legged/AutoMovieMotionInvertebrate";

/**
 * Stage lateral undulation of a nematode with its head held at the origin.
 *
 * @see {@link AutoMovieEngineMotionChain.wave} for admission and sampling.
 * @see {@link https://doi.org/10.1073/pnas.1003016107 | Fang-Yen et al. on travelling body waves in nematodes}
 */
export function wormUndulation(
  props: AutoMovieMotionInvertebrate.IWormUndulation,
): ReturnType<typeof AutoMovieEngineMotionChain.wave> {
  return AutoMovieEngineMotionChain.wave({
    ...props,
    type: "serpenoid",
    plane: { x: 1, y: 0, z: 0 },
  });
}
