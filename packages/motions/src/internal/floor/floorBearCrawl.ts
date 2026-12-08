import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCrawl,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { floorCrawl } from "./floorCrawl";

/**
 * Crawl on the hands and feet with the knees held above the floor.
 */
export function floorBearCrawl(
  context: IAutoMovieMotionHumanActionContext<Omit<IAutoMovieMotionHumanCrawl.IParams, "kind">>,
): IAutoMovieMotionHumanPrepared {
  return floorCrawl({
    ...context,
    params: { ...context.params, kind: "bear" },
  });
}
