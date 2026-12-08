import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCrawl,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { floorCrawl } from "../../../floor/floorCrawl";

/** Prepare the complete crawl base and its contact events. */
export function prepare(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCrawl.IParams>,
): IAutoMovieMotionHumanPrepared {
  return floorCrawl(context);
}
