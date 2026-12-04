import type { IPreparedCrawlFootPlacement } from "./IPreparedCrawlFootPlacement";
import type { AutoMovieHumanSide } from "@automovie/interface";
import { prepareHumanFootAt } from "../../../posture/internal/prepareHumanFootAt";

/*
 * Each tucked foot's placement reader at its toe joint (`HumanFoot.prepareAt`
 * at the mtp socket), whose contact point alone changes as the foot follows its
 * knee.
 *
 * Part of `crawl.plan`, which prepares it once per plan.
 * Parameter prepared: What the plan prepared for it.
 * Returns: The plan's `placing`.
 */
export function crawlFootPlacing(
  prepared: IPreparedCrawlFootPlacement,
): (side: AutoMovieHumanSide) => ReturnType<ReturnType<typeof prepareHumanFootAt>> {
  const { body, tucks }: IPreparedCrawlFootPlacement = prepared;
  return (side: AutoMovieHumanSide) => {
    const { heading, pitch } = tucks[side].foot;
    return prepareHumanFootAt(body, side, "mtp")(heading, pitch);
  };
}
