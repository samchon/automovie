import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { IPreparedCrawlPose } from "./IPreparedCrawlPose";
import { prepareCrawlTrunkPosture } from "./prepareCrawlTrunkPosture";

/**
 * The crawl's frame posture (`crawlFrame.preparePosed`) at a ratio of its pitch
 * and a turn of `degrees`, its hips hiked by `hike`, under the body's own
 * heading.
 *
 * Part of `crawl.plan`, which prepares it once per plan.
 * Parameter prepared: What the plan prepared for it.
 * Returns: The plan's `posed`, prepared by the pitch's `degrees` and read by
 * the ratio and the hike.
 */
export function crawlPosed(
  prepared: IPreparedCrawlPose,
): (
  degrees: number,
) => (ratio: number, hike?: number) => IAutoMovieMotionHumanPosture {
  const { body, yaw }: IPreparedCrawlPose = prepared;
  const posed: ReturnType<typeof prepareCrawlTrunkPosture> =
    prepareCrawlTrunkPosture(body, yaw);
  return (degrees: number) =>
    (ratio: number, hike: number = 0): IAutoMovieMotionHumanPosture =>
      posed(degrees, -40, ratio, hike);
}
