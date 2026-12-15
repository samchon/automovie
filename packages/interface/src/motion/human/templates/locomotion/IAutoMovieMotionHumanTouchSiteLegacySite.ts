import type { IAutoMovieMotionHumanTouchSite } from "./IAutoMovieMotionHumanTouchSite";

/**
 * An earlier untagged site, read by the member it supplies: `draw`, `within`
 * or `along`, and otherwise an offset.
 */
export type IAutoMovieMotionHumanTouchSiteLegacySite = (
  | IAutoMovieMotionHumanTouchSite.ILegacyOffset
  | IAutoMovieMotionHumanTouchSite.ILegacyDraw
  | IAutoMovieMotionHumanTouchSite.ILegacyReach
  | IAutoMovieMotionHumanTouchSite.ILegacyAlong
) & { type?: never };
