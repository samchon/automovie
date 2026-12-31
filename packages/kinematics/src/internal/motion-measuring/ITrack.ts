import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { IMeasureOpen } from "./IMeasureOpen";
import type { ITrackBend } from "./ITrackBend";
import type { ITrackEnd } from "./ITrackEnd";

/** One frame seen from another over a time. Each second and side is read once. */
export interface ITrack {
  /** Seconds at which it is not smooth, in any order. */
  readonly cuts: readonly number[];

  /** Prepare an analytic second derivative only when the measure requests one. */
  readonly directBend?: () => ((second: number, side: AutoMovieCompilerSide) => ITrackBend) | null;

  /** Read it at one second and side. */
  readonly read: (
    second: number,
    side: AutoMovieCompilerSide,
  ) => ITrackEnd | IMeasureOpen;
}
