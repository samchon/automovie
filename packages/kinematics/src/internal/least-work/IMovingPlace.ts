import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { IPlaceState } from "./IPlaceState";

/** A place and an attitude that are known at every second. */
export interface IMovingPlace {
  /** Give them with their velocity, or say what is missing. */
  readonly read: (
    second: number,
    side: AutoMovieCompilerSide,
  ) => IPlaceState | string;

  /** Seconds at which one of the curves behind it has a knot, in any order. */
  readonly knots: readonly number[];
}
