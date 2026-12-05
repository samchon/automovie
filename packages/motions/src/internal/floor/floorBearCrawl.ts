import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanCrawl, IAutoMovieMotionHumanPrepared } from "@automovie/interface";

import { AutoMovieMotionHumanFloor } from "../../floor/AutoMovieMotionHumanFloor";

/**
 * Crawl on the hands and feet with the knees held above the floor.
 */
export function floorBearCrawl(
  context: IAutoMovieMotionHumanActionContext<Omit<IAutoMovieMotionHumanCrawl.IParams, "kind">>,
): IAutoMovieMotionHumanPrepared {
  return AutoMovieMotionHumanFloor.crawl({ ...context, params: { ...context.params, kind: "bear" } });
}
