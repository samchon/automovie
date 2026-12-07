import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCrawl,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { floorCrawl } from "./floorCrawl";

/**
 * Walk the hands out and the feet in, then rise to standing.
 */
export function floorInchworm(
  context: IAutoMovieMotionHumanActionContext<Omit<IAutoMovieMotionHumanCrawl.IParams, "kind">>,
): IAutoMovieMotionHumanPrepared {
  return floorCrawl({
    ...context,
    params: { ...context.params, kind: "inchworm" },
  });
}
