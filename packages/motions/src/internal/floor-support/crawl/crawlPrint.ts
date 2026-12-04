import type { IPreparedCrawlPrint } from "./IPreparedCrawlPrint";
import type { IAutoMovieVector3 } from "@automovie/interface";
import {
  prepareHumanFramePoint,
} from "../../../posture/internal/prepareHumanFramePoint";
import { AutoMovieEngineVector3 } from "@automovie/engine";

/*
 * A limb's print on the floor frame: its nominal place moved along the heading
 * by the stride's share at its placement, the landed share for the first.
 *
 * Part of `crawl.plan`, which prepares it once per plan.
 * Parameter prepared: What the plan prepared for it.
 * Returns: The plan's `print`.
 */
export function crawlPrint(
  prepared: IPreparedCrawlPrint,
): (
  at: IAutoMovieVector3,
  centred: (j: number) => number,
) => (j: number) => IAutoMovieVector3 {
  const { frame, stride, landed }: IPreparedCrawlPrint = prepared;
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
