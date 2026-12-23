import type { IAutoMovieGeometryError, IAutoMovieResult } from "@automovie/interface";

import type { ISurfaceJet1 } from "./ISurfaceJet1";
import type { IAutoMovieLoftSectionFrame } from "../../../geometry/loft/IAutoMovieLoftSectionFrame";

/** First-order loft jet reader and the non-solid frame when requested. */
export interface IPreparedSampler1 {
  readonly frame: IAutoMovieLoftSectionFrame | null;
  readonly read: (
    t: number,
  ) => IAutoMovieResult<ISurfaceJet1, IAutoMovieGeometryError, null>;
}
