import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";

/**
 * An arbitrary world direction, normalized by the reading.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanFitGoalsDirectionAxis {
  /** Discriminant of a world direction. */
  type: "direction";

  /** The finite nonzero world direction held. */
  direction: IAutoMovieVector3;

  /** Never present: a direction names no world axis. */
  axis?: never;
}
