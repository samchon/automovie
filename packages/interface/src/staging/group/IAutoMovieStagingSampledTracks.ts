import type { IAutoMovieStagingTracks } from "./IAutoMovieStagingTracks";

/** A scalar over time. The last sample ends the interval. */
export interface IAutoMovieStagingSampledTracks {
  readonly type: "samples";
  /** Local seconds in increasing order and the scalar there, linear between samples. */
  readonly samples: readonly [IAutoMovieStagingTracks.ISample, ...IAutoMovieStagingTracks.ISample[]];
  /** One track per table, in the order stated. */
  readonly reads: readonly [IAutoMovieStagingTracks.IRead, ...IAutoMovieStagingTracks.IRead[]];
}
