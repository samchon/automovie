import { AutoMovieEngineLoftPoint } from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieLoftChain,
} from "@automovie/interface";

import { humanBodyStripClamp } from "./humanBodyStripClamp";

/** Surface point of a chain at a chart point, the station clamped into the chain. */
export function humanBodyStripSurface(
  chain: IAutoMovieLoftChain,
  s: number,
  t: number,
): AutoMovieVector3Tuple {
  return AutoMovieEngineLoftPoint.point(
    chain,
    humanBodyStripClamp(chain, s),
    t,
  );
}
