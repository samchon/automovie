import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { IMassPoint } from "./IMassPoint";

/** The level way of a common mass, or its height. Each leaves the other at 0. */
export interface IMassTrack {
  /** Seconds at which it begins a new piece, with both ends, rising. */
  readonly seconds: readonly number[];

  /** Smooth landings where the supported piece starts with the acceleration of free flight. */
  readonly landings?: ReadonlySet<number>;

  /** Smooth releases where the supported piece ends with the acceleration of free flight. */
  readonly releases?: ReadonlySet<number>;

  readonly read: (second: number, side: AutoMovieCompilerSide, bearer?: IMassTrack.Bearer) => IMassPoint;
}

export namespace IMassTrack {
  /** Read the way of an earlier group while evaluating one point of a stack. */
  export type Bearer = (track: IMassTrack, second: number, side: AutoMovieCompilerSide) => IMassPoint;
}
