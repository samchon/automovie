import type { IAutoMovieMotionHumanTargetGrid } from "./IAutoMovieMotionHumanTargetGrid";

/**
 * A place of the air around the performer, by three names.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanTargetGridGrid
  extends
    IAutoMovieMotionHumanTargetGrid.IWithoutAdjustment,
    IAutoMovieMotionHumanTargetGrid.IWithoutExplicit {
  /** Absent: the untagged grid record is identified by its three names. */
  type?: never;

  /** Never present: a grid place names no whole place. */
  name?: never;

  /** How high. */
  height: IAutoMovieMotionHumanTargetGrid.Height;

  /** How far to the acting hand's side. */
  lateral: IAutoMovieMotionHumanTargetGrid.Lateral;

  /** How far ahead. */
  distance: IAutoMovieMotionHumanTargetGrid.Distance;

  /** Which way the place faces; back at the performer when absent. */
  facing?: "performer" | "up";
}
