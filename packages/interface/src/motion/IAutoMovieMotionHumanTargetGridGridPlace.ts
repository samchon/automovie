import type { IAutoMovieMotionHumanTargetGridGrid } from "./IAutoMovieMotionHumanTargetGridGrid";

/** A place by its three grid names, tagged. */
export interface IAutoMovieMotionHumanTargetGridGridPlace extends Omit<
  IAutoMovieMotionHumanTargetGridGrid,
  "type"
> {
  /** Discriminant of the grid place. */
  type: "grid";
}
