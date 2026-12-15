import type { IAutoMovieMotionHumanTargetGrid } from "./IAutoMovieMotionHumanTargetGrid";

/** A place of the air around the performer, by three names. */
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
