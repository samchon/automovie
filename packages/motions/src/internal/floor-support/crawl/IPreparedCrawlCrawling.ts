import type {
  IAutoMovieMotionHumanCrawl,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * The `crawling` of `crawl.plan`, built from what that plan prepared.
 */
/**
 * What `crawl.plan` prepared for its `crawling`.
 */
export interface IPreparedCrawlCrawling {
  /**
   * The `kneeling` `crawl.plan` prepared.
   */
  kneeling: (
    posture: IAutoMovieMotionHumanPosture,
    at: Readonly<Record<IAutoMovieMotionHumanCrawl.Limb, IAutoMovieVector3>>,
    level: number,
    back: number,
    lean: number,
    palms?: boolean,
  ) => IAutoMovieMotionHumanPosture;

  /**
   * The `place` `crawl.plan` prepared.
   */
  places: Readonly<Record<IAutoMovieMotionHumanCrawl.Limb, (
    t: number,
  ) => IAutoMovieVector3>>;

  /**
   * The `speed` `crawl.plan` prepared.
   */
  speed: number;

  /**
   * The `cycles` `crawl.plan` prepared.
   */
  cycles: number;

  /**
   * The `period` `crawl.plan` prepared.
   */
  period: number;

  /**
   * The `downAt` `crawl.plan` prepared.
   */
  downAt: number;
}
