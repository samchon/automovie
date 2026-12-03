import type {
  IAutoMovieMotionHumanCrawl,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * The crawl's posture once down: the hips travelling at a constant speed
 * through the cycles, each limb at its trajectory's place, the trunk at the crawl's
 * full lean.
 *
 * Part of `crawl.plan`, which prepares it once per plan.
 * Parameter prepared: What the plan prepared for it.
 * Returns: The plan's `crawling`.
 */
export function crawlCrawling(
  prepared: crawlCrawling.IPrepared,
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
  }: crawlCrawling.IPrepared = prepared;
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

/*
 * The `crawling` of `crawl.plan`, built from what that plan prepared.
 */
export namespace crawlCrawling {
  /*
   * What `crawl.plan` prepared for its `crawling`.
   */
  export interface IPrepared {
    /*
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

    /*
     * The `place` `crawl.plan` prepared.
     */
    places: Readonly<Record<IAutoMovieMotionHumanCrawl.Limb, (t: number) => IAutoMovieVector3>>;

    /*
     * The `speed` `crawl.plan` prepared.
     */
    speed: number;

    /*
     * The `cycles` `crawl.plan` prepared.
     */
    cycles: number;

    /*
     * The `period` `crawl.plan` prepared.
     */
    period: number;

    /*
     * The `downAt` `crawl.plan` prepared.
     */
    downAt: number;
  }
}
