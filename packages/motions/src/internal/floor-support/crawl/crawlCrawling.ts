import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { IPreparedCrawlCrawling } from "./IPreparedCrawlCrawling";

/**
 * The crawl's posture once down: the hips travelling at a constant speed
 * through the cycles, each limb at its trajectory's place, the trunk at the crawl's
 * full lean.
 *
 * Part of `crawl.plan`, which prepares it once per plan.
 * Parameter prepared: What the plan prepared for it.
 * Returns: The plan's `crawling`.
 */
export function crawlCrawling(
  prepared: IPreparedCrawlCrawling,
): (
  posture: IAutoMovieMotionHumanPosture,
  t: number,
) => IAutoMovieMotionHumanPosture {
  const {
    kneeling,
    places,
    speed,
    cycles,
    period,
    downAt,
  }: IPreparedCrawlCrawling = prepared;
  const length: number = cycles * period;
  return (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ): IAutoMovieMotionHumanPosture =>
    kneeling(
      posture,
      {
        leftKnee: places.leftKnee(t),
        rightKnee: places.rightKnee(t),
        leftHand: places.leftHand(t),
        rightHand: places.rightHand(t),
      },
      speed * Math.min(length, Math.max(0, t - downAt)),
      0,
      1,
    );
}
