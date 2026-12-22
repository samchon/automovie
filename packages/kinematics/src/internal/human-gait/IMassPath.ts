import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IMassState } from "./IMassState";

/** The solved path of a linear pendulum. */
export interface IMassPath {
  /** The pendulum's `w`, per second. */
  frequency: number;

  /** The state until the first span, and from the last one on. */
  first: IMassState;
  last: IMassState;

  /** In order without gaps. None for a mass that stays in its last state. */
  spans: readonly {
    start: number;
    end: number;

    /** Where the span's even part runs, metres. */
    from: IAutoMovieVector3;
    to: IAutoMovieVector3;

    /** What the mass has beyond it at either end, which dies out into the span as a hyperbolic sine. */
    near: IAutoMovieVector3;
    far: IAutoMovieVector3;
  }[];
}
