import type { IAutoMovieMotionHumanTouchSite } from "./IAutoMovieMotionHumanTouchSite";

/** A site along a prop contact that has a length. */
export interface IAutoMovieMotionHumanTouchSiteAlong
  extends IAutoMovieMotionHumanTouchSite.ILegacyAlong {
  /** Discriminant of the share along the contact. */
  type: "along";
}
