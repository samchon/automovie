import type { IAutoMovieMotionHumanCrawl } from "@automovie/interface";

/**
 * Shared crawl measurements. The support planner uses the same hand lift.
 */
export const CRAWL_KINDS = [
  "knees",
  "bear",
  "inchworm",
] as const satisfies readonly IAutoMovieMotionHumanCrawl.Kind[];
