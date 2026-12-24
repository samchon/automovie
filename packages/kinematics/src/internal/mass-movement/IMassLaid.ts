import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { IMassPoint } from "./IMassPoint";

/** The whole way of a common mass in level axes. */
export interface IMassLaid {
  /** Seconds at which it begins a new piece, with both ends, rising. */
  readonly seconds: readonly number[];

  readonly read: (second: number, side: AutoMovieCompilerSide) => IMassPoint;
}
