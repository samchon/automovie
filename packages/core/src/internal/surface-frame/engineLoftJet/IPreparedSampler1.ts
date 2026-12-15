import type {
  IAutoMovieGeometryError,
  IAutoMovieLoftSectionFrame,
  IAutoMovieResult,
} from "@automovie/interface";

import type { ISurfaceJet1 } from "./ISurfaceJet1";

/** Station-scoped first-order loft jet reader paired with its prepared frame when non-solid. */
export interface IPreparedSampler1 {
  readonly frame: IAutoMovieLoftSectionFrame | null;
  readonly read: (
    t: number,
  ) => IAutoMovieResult<ISurfaceJet1, IAutoMovieGeometryError, null>;
}
