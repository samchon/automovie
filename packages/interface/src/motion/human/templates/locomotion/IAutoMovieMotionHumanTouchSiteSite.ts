import type { IAutoMovieMotionHumanTouchSiteAlong } from "./IAutoMovieMotionHumanTouchSiteAlong";
import type { IAutoMovieMotionHumanTouchSiteDraw } from "./IAutoMovieMotionHumanTouchSiteDraw";
import type { IAutoMovieMotionHumanTouchSiteOffset } from "./IAutoMovieMotionHumanTouchSiteOffset";
import type { IAutoMovieMotionHumanTouchSiteReach } from "./IAutoMovieMotionHumanTouchSiteReach";

/** A tagged site. */
export type IAutoMovieMotionHumanTouchSiteSite =
  | IAutoMovieMotionHumanTouchSiteOffset
  | IAutoMovieMotionHumanTouchSiteDraw
  | IAutoMovieMotionHumanTouchSiteReach
  | IAutoMovieMotionHumanTouchSiteAlong;
