import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { prepareHumanFramePoint } from "../../../posture/internal/prepareHumanFramePoint";
import { crawlFeet } from "./crawlFeet";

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
): (
  at: IAutoMovieVector3,
  centred: (j: number) => number,
) => (j: number) => IAutoMovieVector3 {
  const { frame, stride, landed }: crawlPrint.IPrepared = prepared;
  const point = prepareHumanFramePoint(frame);
  return (
    at,
    centred,
  ) => (j: number): IAutoMovieVector3 =>
      point(
        AutoMovieEngineVector3.add(at, {
          x: 0,
          y: 0,
          z: stride * (j === 0 ? landed : centred(j)),
        }),
      );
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
     * The `stride` `crawl.plan` prepared.
     */
    stride: number;

    /*
     * The `landed` `crawl.plan` prepared.
     */
    landed: number;

  }
}
