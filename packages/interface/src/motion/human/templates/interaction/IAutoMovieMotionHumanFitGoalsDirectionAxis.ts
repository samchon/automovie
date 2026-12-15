import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";

/** An arbitrary world direction, normalized by the reading. */
export interface IAutoMovieMotionHumanFitGoalsDirectionAxis {
  /** Discriminant of a world direction. */
  type: "direction";

  /** The finite nonzero world direction held. */
  direction: IAutoMovieVector3;

  /** Never present: a direction names no world axis. */
  axis?: never;
}
