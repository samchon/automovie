import type { IAutoMovieStagingTracks } from "@automovie/interface";

import type { ICoordinateKey } from "./ICoordinateKey";

/** One keyed wish or addition before its clock is bound. */
export interface ICoordinateTrack extends Pick<
  IAutoMovieStagingTracks.IRead,
  "of" | "axis" | "owned"
> {
  readonly keys: readonly ICoordinateKey[];
}
