import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { FLAT } from "./FLAT";
import { prepareCrawlPalms } from "./prepareCrawlPalms";

/**
 * Prepare the two flat-palm target frames for one crawl plan. Only their
 * floor points and the current trunk change; each arm's original default
 * elbow solve still runs on that posture and point.
 */
export function prepareCrawlLaidPalms(
  body: IAutoMovieMotionHumanBody,
  forward: IAutoMovieVector3,
): ReturnType<typeof prepareCrawlPalms> {
  return prepareCrawlPalms(body, forward, FLAT);
}
