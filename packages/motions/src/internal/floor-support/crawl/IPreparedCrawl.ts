import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { IFloorEntryStart } from "../IFloorEntryStart";
import type { ICrawlDescentInput } from "./ICrawlDescentInput";

/*
 * The `whole` of `crawl.plan`, built from what that plan prepared.
 */
/**
 * What `crawl.plan` prepared for its `whole`.
 */
export interface IPreparedCrawl {
  /**
   * The `duration` `crawl.plan` prepared.
   */
  duration: number;

  /**
   * The `down` `crawl.plan` prepared.
   */
  down: ICrawlDescentInput | null;

  /**
   * The `downAt` `crawl.plan` prepared.
   */
  downAt: number;

  /**
   * The `window` `crawl.plan` prepared.
   */
  window: IAutoMovieMotionHumanBalance.Window;

  /**
   * The `crawling` `crawl.plan` prepared.
   */
  crawling: (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ) => IAutoMovieMotionHumanPosture;

  /**
   * The `body` `crawl.plan` prepared.
   */
  body: IAutoMovieMotionHumanBody;

  /**
   * The `entered` `crawl.plan` prepared.
   */
  entered: IFloorEntryStart["entered"];

  /**
   * The `clock` `crawl.plan` prepared.
   */
  clock: IAutoMovieMotionClock;

  /**
   * The standing posture the crawl's base holds, its way down written over
   * it.
   */
  standing: IAutoMovieMotionHumanPosture;
}
