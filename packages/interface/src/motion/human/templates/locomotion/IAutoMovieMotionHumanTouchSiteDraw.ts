import type { IAutoMovieMotionHumanTouchSite } from "./IAutoMovieMotionHumanTouchSite";

/** A site the seed draws within a radius. */
export interface IAutoMovieMotionHumanTouchSiteDraw
  extends IAutoMovieMotionHumanTouchSite.ILegacyDraw {
  /** Discriminant of the seeded draw. */
  type: "draw";
}
