import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/*
 * The `solved` of `crawl.plan`, built from what that plan prepared.
 */
/**
 * What `crawl.plan` prepared for its `solved`.
 */
export interface IPreparedCrawlPitch {
  /**
   * The `body` `crawl.plan` prepared.
   */
  body: IAutoMovieMotionHumanBody;

  /**
   * The `measured` `crawl.plan` prepared.
   */
  measured: IAutoMovieMotionHumanFrame;

  /**
   * The `hipY` `crawl.plan` prepared.
   */
  hipY: number;

  /**
   * The `shoulderY` `crawl.plan` prepared.
   */
  shoulderY: number;

  /**
   * The `posed` `crawl.plan` prepared.
   */
  posed: (
    degrees: number,
  ) => (ratio: number, hike?: number) => IAutoMovieMotionHumanPosture;
}
