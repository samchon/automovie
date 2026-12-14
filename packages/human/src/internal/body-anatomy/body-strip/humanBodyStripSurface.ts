import { AutoMovieCoreLoftPoint } from "@automovie/core";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieLoftChain,
  IAutoMovieResult,
} from "@automovie/interface";

import { humanBodyStripClamp } from "./humanBodyStripClamp";

/** Surface point of a chain at a chart point, the station clamped into the chain. */
export function humanBodyStripSurface(
  chain: IAutoMovieLoftChain,
  s: number,
  t: number,
): IAutoMovieResult<AutoMovieVector3Tuple, IAutoMovieGeometryError, null> {
  return AutoMovieCoreLoftPoint.point(
    chain,
    humanBodyStripClamp(chain, s),
    t,
  );
}
