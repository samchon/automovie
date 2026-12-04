import { AutoMovieEngineLoftChain } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieLoftChain } from "@automovie/interface";

import { start } from "./start";
import { stop } from "./stop";

export function axis(
  chain: IAutoMovieLoftChain,
  s: number,
): AutoMovieVector3Tuple {
  return AutoMovieEngineLoftChain.axis(
    chain,
    Math.min(stop(chain), Math.max(start(chain), s)),
  );
}
