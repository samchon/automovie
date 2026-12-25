import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { IMassPoint } from "./IMassPoint";

/** The level way of a mass that balances over even ground, over one stretch. */
export interface IMassLean {
  /** Number of the run of stretches that was found together. */
  readonly run: number;

  /** Seconds between which a cubic comes near enough, without the ends. */
  readonly seconds: readonly number[];

  /** Where the mass is in the world, in level axes, with a height of 0. */
  readonly read: (second: number, side: AutoMovieCompilerSide) => IMassPoint;
}
