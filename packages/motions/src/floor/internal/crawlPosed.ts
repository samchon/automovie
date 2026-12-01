import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { crawlFrame } from "./crawlFrame";

/*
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
  prepared: crawlPosed.IPrepared,
): (
  degrees: number,
) => (ratio: number, hike?: number) => IAutoMovieMotionHumanPosture {
  const { body, yaw }: crawlPosed.IPrepared = prepared;
  return (
    degrees: number,
  ): ((ratio: number, hike?: number) => IAutoMovieMotionHumanPosture) => {
    const posed: (
      ratio: number,
      hike: number,
    ) => IAutoMovieMotionHumanPosture = crawlFrame.preparePosed(
      body,
      yaw,
      degrees,
      -40,
    );
    return (ratio: number, hike: number = 0): IAutoMovieMotionHumanPosture =>
      posed(ratio, hike);
  };
}

/*
 * The `posed` of `crawl.plan`, built from what that plan prepared.
 */
export namespace crawlPosed {
  /*
   * What `crawl.plan` prepared for its `posed`.
   */
  export interface IPrepared {
    /*
     * The `body` `crawl.plan` prepared.
     */
    body: IAutoMovieMotionHumanBody;

    /*
     * The `yaw` `crawl.plan` prepared.
     */
    yaw: number;
  }
}
