import type {
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";

import { prepareWeightAt } from "../../../law/human-physics/prepareWeightAt";
import type { ICrawlDescentInput } from "../ICrawlDescentInput";
import type { IPreparedCrawl } from "../IPreparedCrawl";

/** The standing entry's descent and stride, with hip balance on its window. */
export function prepareDescent(
  down: ICrawlDescentInput,
  downAt: number,
  window: IAutoMovieMotionHumanBalance.Window,
  crawl: IPreparedCrawl["crawling"],
): IAutoMovieMotionHumanPrimitive["write"] {
  const weight = prepareWeightAt(window?.by === "hips" ? window : null);
  return (posture, t): IAutoMovieMotionHumanPosture =>
    t < downAt ? down.write(posture, t, weight(t)) : crawl(posture, t);
}
