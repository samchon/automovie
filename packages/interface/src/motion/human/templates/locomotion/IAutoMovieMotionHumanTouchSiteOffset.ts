import type { IAutoMovieMotionHumanTouchSite } from "./IAutoMovieMotionHumanTouchSite";

/** A site stated as an offset in the region's surface. */
export interface IAutoMovieMotionHumanTouchSiteOffset
  extends IAutoMovieMotionHumanTouchSite.ILegacyOffset {
  /** Discriminant of the stated offset. */
  type: "offset";
}
