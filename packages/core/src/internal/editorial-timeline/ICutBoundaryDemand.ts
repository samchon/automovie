import type { IAutoMovieClip } from "@automovie/interface";

/** A hard cut's two shot-local reads, shared by every valid requirement on it. */
export interface ICutBoundaryDemand {
  /** Object clips from the shot leaving the cut. */
  outgoing: readonly IAutoMovieClip[];

  /** Shot-local end of the outgoing play, in seconds. */
  end: number;

  /** Object clips from the shot entering the cut. */
  incoming: readonly IAutoMovieClip[];

  /** Shot-local start of the incoming play, in seconds. */
  start: number;
}
