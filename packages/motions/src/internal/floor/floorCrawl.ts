import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCrawl,
} from "@automovie/interface";

import { prepareCrawl } from "./prepareCrawl";

/**
 * Crawl along the entry heading for a whole number of cycles.
 */
export function floorCrawl(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCrawl.IParams>,
): ReturnType<typeof prepareCrawl> {
  return prepareCrawl(context, context.params, {});
}
