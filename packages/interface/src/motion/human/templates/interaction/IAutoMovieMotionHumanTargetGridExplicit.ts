import type { IAutoMovieMotionHumanTarget } from "./IAutoMovieMotionHumanTarget";
import type { IAutoMovieMotionHumanTargetGrid } from "./IAutoMovieMotionHumanTargetGrid";

/**
 * A place stated as its share record, with where the shares come from.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanTargetGridExplicit
  extends
    IAutoMovieMotionHumanTargetGrid.IWithoutGrid,
    IAutoMovieMotionHumanTargetGrid.IWithoutAdjustment {
  /** Discriminant of the explicit share record. */
  type: "explicit";

  /** Never present: an explicit record names no place. */
  name?: never;

  /** The share record. */
  explicit: IAutoMovieMotionHumanTarget.IDefault;

  /** A citation, or `provisional: <capture case name>`. */
  source: string;
}
