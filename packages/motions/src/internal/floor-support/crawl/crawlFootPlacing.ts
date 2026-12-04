import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { prepareHumanFootAt } from "../../../posture/internal/prepareHumanFootAt";
import { crawlFeet } from "./crawlFeet";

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
  prepared: crawlFootPlacing.IPrepared,
): (side: AutoMovieHumanSide) => ReturnType<ReturnType<typeof prepareHumanFootAt>> {
  const { body, tucks }: crawlFootPlacing.IPrepared = prepared;
  return (side: AutoMovieHumanSide) => {
    const { heading, pitch } = tucks[side].foot;
    return prepareHumanFootAt(body, side, "mtp")(heading, pitch);
  };
}

/*
 * The `placing` of `crawl.plan`, built from what that plan prepared.
 */
export namespace crawlFootPlacing {
  /*
   * What `crawl.plan` prepared for its `placing`.
   */
  export interface IPrepared {
    /*
     * The `body` `crawl.plan` prepared.
     */
    body: IAutoMovieMotionHumanBody;

    /*
     * The `tucks` `crawl.plan` prepared.
     */
    tucks: ReturnType<typeof crawlFeet.planted>["tucks"];
  }
}
