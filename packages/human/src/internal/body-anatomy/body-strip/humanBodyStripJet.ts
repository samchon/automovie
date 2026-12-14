import { AutoMovieCoreLoftJet } from "@automovie/core";
import type {
  IAutoMovieGeometryError,
  IAutoMovieLoftChain,
  IAutoMovieLoftSurfaceJet,
  IAutoMovieResult,
} from "@automovie/interface";

import { humanBodyStripClamp } from "./humanBodyStripClamp";

/** Read a supported analytic jet. A legacy chain uses its sampled surface. */
export function humanBodyStripJet(
  chain: IAutoMovieLoftChain,
  s: number,
  t: number,
): IAutoMovieResult<IAutoMovieLoftSurfaceJet | null, IAutoMovieGeometryError, null> {
  return AutoMovieCoreLoftJet.carries(chain)
    ? AutoMovieCoreLoftJet.at(chain, humanBodyStripClamp(chain, s), t)
    : { success: true, value: null };
}
