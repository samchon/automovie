import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieProficiency,
} from "@automovie/interface";

import type { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanPerformance } from "../../primitives/human/perform/AutoMovieMotionHumanPerformance";
import { VARIATION_RATIO } from "./VARIATION_RATIO";

/*
 * What the variation capture's series of repeats share: the repeat count, the
 * spread ratio every series is held to, the stage a series is performed on.
 */
export namespace VariationSeries {
  /*
   * Repeats per series.
   */
  export const REPEATS: number = 32;

  /*
   * The least ratio of a spread at proficiency 0 to that at proficiency 1.
   */
  export const RATIO: number = VARIATION_RATIO;

  /*
   * One performer at the origin facing +Z, trained by default, and an
   * optional partner a gap ahead facing back.
   */
  export function perform(
    body: IAutoMovieMotionHumanBody,
    chain: AutoMovieMotionHumanChain,
    partner?: IPerformPartner,
    proficiency: IAutoMovieProficiency = { type: "level", level: "trained" },
  ): ReturnType<typeof AutoMovieMotionHumanPerformance.prepare> {
    const performers: IAutoMovieMotionHumanPerformer[] = [
      {
        subject: "a",
        body,
        at: { x: 0, y: 0, z: 0 },
        yaw: 0,
        proficiency,
      },
    ];
    if (partner !== undefined)
      performers.push({
        subject: "b",
        body: partner.body,
        at: { x: 0, y: 0, z: partner.gap },
        yaw: 180,
        proficiency: { type: "level", level: "trained" },
      });
    return AutoMovieMotionHumanPerformance.prepare({
      seed: "variation",
      performers,
      composition: chain.node,
    });
  }
}

/*
 * The record of `IPerformPartner`'s site.
 */
type IPerformPartner = { body: IAutoMovieMotionHumanBody; gap: number };
