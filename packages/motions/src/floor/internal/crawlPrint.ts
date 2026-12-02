import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanCrawl,
  IAutoMovieVector3,
} from "@automovie/interface";

import { crawlFeet } from "./crawlFeet";
import { humanFramePoint } from "../../posture/internal/humanFramePoint";

/*
 * A limb's print on the floor frame: its nominal place moved along the heading
 * by the stride's share at its placement, the landed share for the first.
 *
 * Part of `crawl.plan`, which prepares it once per plan.
 * Parameter prepared: What the plan prepared for it.
 * Returns: The plan's `print`.
 */
export function crawlPrint(
  prepared: crawlPrint.IPrepared,
): (limb: IAutoMovieMotionHumanCrawl.Limb) => (j: number) => IAutoMovieVector3 {
  const { frame, nominal, stride, landed, centred }: crawlPrint.IPrepared =
    prepared;
  return (
    limb: IAutoMovieMotionHumanCrawl.Limb,
  ): ((j: number) => IAutoMovieVector3) => {
    const at: IAutoMovieVector3 = nominal[limb];
    const centredAt: (j: number) => number = centred(limb);
    return (j: number): IAutoMovieVector3 =>
      humanFramePoint(
        frame,
        AutoMovieEngineVector3.add(at, {
          x: 0,
          y: 0,
          z: stride * (j === 0 ? landed : centredAt(j)),
        }),
      );
  };
}

/*
 * The `print` of `crawl.plan`, built from what that plan prepared.
 */
export namespace crawlPrint {
  /*
   * What `crawl.plan` prepared for its `print`.
   */
  export interface IPrepared {
    /*
     * The `frame` `crawl.plan` prepared.
     */
    frame: ReturnType<typeof crawlFeet.planted>["frame"];

    /*
     * The `nominal` `crawl.plan` prepared.
     */
    nominal: Record<IAutoMovieMotionHumanCrawl.Limb, IAutoMovieVector3>;

    /*
     * The `stride` `crawl.plan` prepared.
     */
    stride: number;

    /*
     * The `landed` `crawl.plan` prepared.
     */
    landed: number;

    /*
     * The `centred` `crawl.plan` prepared.
     */
    centred: (limb: IAutoMovieMotionHumanCrawl.Limb) => (j: number) => number;
  }
}
