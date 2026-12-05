import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanCrawl, IAutoMovieMotionHumanPrepared } from "@automovie/interface";

import { AutoMovieMotionHumanFloor } from "../../floor/AutoMovieMotionHumanFloor";

/**
 * Walk the hands out and the feet in, then rise to standing.
 */
export function floorInchworm(
  context: IAutoMovieMotionHumanActionContext<Omit<IAutoMovieMotionHumanCrawl.IParams, "kind">>,
): IAutoMovieMotionHumanPrepared {
  return AutoMovieMotionHumanFloor.crawl({
    ...context,
    params: { ...context.params, kind: "inchworm" },
  });
}
