import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

/*
 * The `posed` of `crawl.plan`, built from what that plan prepared.
 */
/**
 * What `crawl.plan` prepared for its `posed`.
 */
export interface IPreparedCrawlPose {
  /**
   * The `body` `crawl.plan` prepared.
   */
  body: IAutoMovieMotionHumanBody;

  /**
   * The `yaw` `crawl.plan` prepared.
   */
  yaw: number;
}
