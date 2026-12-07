import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanCrawl,
} from "@automovie/interface";

import type { ICrawlSwing } from "./ICrawlSwing";

/*
 * The crawl's contact windows: each hand from its landing and each foot from
 * the start bear while its limb is in stance, the foot rolling about its toes'
 * tip without unloading (`crawlFeet.prepareRoll`); on the hands and knees each
 * knee bears from the instant it lands while it is in stance, and a bear crawl
 * holds its knees over the floor, bearing nothing.
 */
/**
 * What `crawl.plan` prepared for its contact windows.
 */
export interface IPreparedCrawlContacts {
  /**
   * Seconds at which the hands are down.
   */
  handsDown: number;

  /** Each limb's swing intervals in action seconds. */
  swings: Readonly<Record<IAutoMovieMotionHumanCrawl.Limb, readonly ICrawlSwing[]>>;

  /**
   * The crawl's seconds.
   */
  duration: number;

  /**
   * Seconds at which the knees are down.
   */
  kneesDown: number;

  /**
   * Whether it is a bear crawl, its knees held over the floor.
   */
  bear: boolean;
  /**
   * Material inherited from each side's entering plant.
   */
  support: Record<
    AutoMovieHumanSide,
    IAutoMovieMotionHumanContactWindow.ISupport
  >;
}
