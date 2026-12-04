import type { AutoMovieVector3Tuple, IAutoMovieLoftChain } from "@automovie/interface";

import { start } from "./start";
import { stop } from "./stop";
import { axis } from "./axis";

export function end(
  chain: IAutoMovieLoftChain,
  which: "top" | "bottom",
): AutoMovieVector3Tuple {
  return axis(chain, which === "top" ? stop(chain) : start(chain));
}
