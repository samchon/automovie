import type { AutoMovieMotionHumanTargetGridBase } from "./AutoMovieMotionHumanTargetGridBase";
import type { IAutoMovieMotionHumanTargetGrid } from "./IAutoMovieMotionHumanTargetGrid";

/**
 * A named place with a nudge.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanTargetGridNudged
  extends
    IAutoMovieMotionHumanTargetGrid.IWithoutGrid,
    IAutoMovieMotionHumanTargetGrid.IWithoutExplicit {
  /** Discriminant of the nudged place. */
  type: "nudged";

  /** Never present: the nudged place is given by `at`. */
  name?: never;

  /** Never present: a nudged place blends no places. */
  between?: never;

  /** Never present: a nudged place has no blend share. */
  share?: never;

  /** The place nudged. */
  at: AutoMovieMotionHumanTargetGridBase;

  /** The nudge. */
  nudge: IAutoMovieMotionHumanTargetGrid.INudge;
}
