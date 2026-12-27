import type { IAutoMovieStagedCurve } from "@automovie/interface";

/** What the coordinates of a body do over the time in which it exists. */
export interface IJoinedCoordinates {
  /** One curve for each coordinate, or `null` for one that never moves. */
  readonly curves: readonly (IAutoMovieStagedCurve | null)[];

  /** The values of those that never move, 0 for the others. */
  readonly still: Float64Array;
}
