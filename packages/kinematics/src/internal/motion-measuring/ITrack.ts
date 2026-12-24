import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { IMeasureOpen } from "./IMeasureOpen";
import type { ITrackEnd } from "./ITrackEnd";

/** One frame seen from another over a time. Each second and side is read once. */
export interface ITrack {
  /** Seconds at which it is not smooth, in any order. */
  readonly cuts: readonly number[];

  /** Read it at one second and side. */
  readonly read: (
    second: number,
    side: AutoMovieCompilerSide,
  ) => ITrackEnd | IMeasureOpen;
}
