import { AutoMovieEngineLoftPoint } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieLoftChain } from "@automovie/interface";

import { clamp } from "./clamp";

export function surface(
  chain: IAutoMovieLoftChain,
  s: number,
  t: number,
): AutoMovieVector3Tuple {
  return AutoMovieEngineLoftPoint.point(chain, clamp(chain, s), t);
}
