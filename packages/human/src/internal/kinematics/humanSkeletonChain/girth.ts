import { AutoMovieEngineLoftChain } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieLoftChain } from "@automovie/interface";

import { PHASES } from "./PHASES";
import { start } from "./start";
import { stop } from "./stop";
import { distance } from "./distance";

export function girth(chain: IAutoMovieLoftChain, s: number): number {
  const ring: AutoMovieVector3Tuple[] = AutoMovieEngineLoftChain.ring(
    chain,
    Math.min(stop(chain), Math.max(start(chain), s)),
    PHASES,
  );
  let perimeter: number = 0;
  ring.forEach((p: AutoMovieVector3Tuple, i: number): void => {
    perimeter += distance(ring[(i + 1) % ring.length]!, p);
  });
  return perimeter / (2 * Math.PI);
}
