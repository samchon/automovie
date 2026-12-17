import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { KNEEL_PHASE_SECONDS } from "../kneeling/KNEEL_PHASE_SECONDS";
import { CRAWL_CYCLE } from "./CRAWL_CYCLE";
import type { ICrawlDescentInput } from "./ICrawlDescentInput";
import type { IPreparedCrawlDescent } from "./IPreparedCrawlDescent";
import { crawlDown } from "./crawlDown";

/**
 * The way down from standing onto all fours (`crawlDown`), or none when the
 * crawl is entered from the floor: the supports take the body in turn, each
 * foot rolling onto its tucked place, and the sit lowers the hips onto the
 * knees and back over the heels.
 *
 * Part of `crawl.plan`, which prepares it once per plan.
 * Parameter prepared: What the plan prepared for it.
 * Returns: The plan's `down`.
 */
export function crawlWayDown(
  prepared: IPreparedCrawlDescent,
): ICrawlDescentInput | null | undefined {
  const {
    entered,
    body,
    standing,
    context,
    period,
    kneeling,
    first,
    pitch,
    tucks,
    bear,
  }: IPreparedCrawlDescent = prepared;
  return entered !== null
    ? null
    : crawlDown({
        body,
        standing,
        entry: context.entry.pose,
        sit:
          ((KNEEL_PHASE_SECONDS.lower + KNEEL_PHASE_SECONDS.sit) * period) / CRAWL_CYCLE,
        kneeling: (
          posture: IAutoMovieMotionHumanPosture,
          back: number,
          lean: number,
          palms?: boolean,
        ): IAutoMovieMotionHumanPosture =>
          kneeling(
            posture,
            first,
            0,
            back,
            lean,
            palms,
          ),
        pitch,
        tucks,
        hover: bear,
        balanced: context.params.balance?.by === "hips",
      });
}
