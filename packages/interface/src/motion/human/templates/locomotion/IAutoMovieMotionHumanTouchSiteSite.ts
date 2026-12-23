import type { IAutoMovieMotionHumanTouchSiteAlong } from "./IAutoMovieMotionHumanTouchSiteAlong";
import type { IAutoMovieMotionHumanTouchSiteDraw } from "./IAutoMovieMotionHumanTouchSiteDraw";
import type { IAutoMovieMotionHumanTouchSiteOffset } from "./IAutoMovieMotionHumanTouchSiteOffset";
import type { IAutoMovieMotionHumanTouchSiteReach } from "./IAutoMovieMotionHumanTouchSiteReach";

/**
 * A tagged site.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export type IAutoMovieMotionHumanTouchSiteSite =
  | IAutoMovieMotionHumanTouchSiteOffset
  | IAutoMovieMotionHumanTouchSiteDraw
  | IAutoMovieMotionHumanTouchSiteReach
  | IAutoMovieMotionHumanTouchSiteAlong;
