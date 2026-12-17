import { AutoMovieCoreMath } from "@automovie/core";

import { HUMAN_BALANCE_TOLERANCE } from "../../balance-authoring/HUMAN_BALANCE_TOLERANCE";
import { CRAWL_MAX_TRUNK_PITCH } from "./CRAWL_MAX_TRUNK_PITCH";

/** First forward lean that reaches the palms, in degrees, for a trial hip position. */
export function findCrawlHandLean(
  short: (degrees: number) => number,
  trunk: number,
  crawlingPitch: number = CRAWL_MAX_TRUNK_PITCH,
): number | null {
  if (short(0) <= 0) return 0;
  if (!(trunk > 0)) return null;
  // The shoulders can pass the wrists before the anatomical limit.
  // Use the actual crawling pose to bracket that earlier crossing.
  let upper: number = Math.min(crawlingPitch, CRAWL_MAX_TRUNK_PITCH);
  if (!(upper > 0)) return null;
  if (short(upper) > 0) {
    if (upper === CRAWL_MAX_TRUNK_PITCH || short(CRAWL_MAX_TRUNK_PITCH) > 0)
      return null;
    upper = CRAWL_MAX_TRUNK_PITCH;
  }
  const tolerance: number = ((HUMAN_BALANCE_TOLERANCE / trunk) * 180) / Math.PI;
  const root = AutoMovieCoreMath.bracketedRootSearch(
    short,
    0,
    upper,
    tolerance,
  ).value;
  return typeof root === "number" && Math.abs(short(root)) <= HUMAN_BALANCE_TOLERANCE
    ? root
    : null;
}
