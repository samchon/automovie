import type { IAutoMovieMotionHumanPrimitive } from "@automovie/interface";

import { prepareFloorEntryDescent } from "../prepareFloorEntryDescent";
import { CRAWL_DOWN } from "./CRAWL_DOWN";
import type { IPreparedCrawl } from "./IPreparedCrawl";
import { prepareDescent } from "./crawl-whole/prepareDescent";

/**
 * The crawl's one primitive over every channel: the way down (`crawlDown`)
 * until the body is down, its hips weighted from the physics window when the
 * hips own it, then the crawl's cycles; entered from the floor, the floor
 * entry's own way down (`floorEntry.prepareDown`) into the cycles.
 *
 * Part of `crawl.plan`, which prepares it once per plan.
 * Parameter prepared: What the plan prepared for it.
 * Returns: The plan's `whole`.
 */
export function crawlWhole(
  prepared: IPreparedCrawl,
): IAutoMovieMotionHumanPrimitive {
  const {
    duration,
    down,
    downAt,
    window,
    crawling,
    body,
    entered,
    clock,
    standing,
  }: IPreparedCrawl = prepared;
  const write = down === null
    ? prepareFloorEntryDescent(
        body,
        entered,
        CRAWL_DOWN,
        clock.ratio("start", "down"),
        crawling,
        standing,
      )
    : prepareDescent(down, downAt, window, crawling);
  return {
    channels: [
      "root",
      "trunk",
      "head",
      "leftLeg",
      "rightLeg",
      "leftHand",
      "rightHand",
      "leftArm",
      "rightArm",
    ],
    start: 0,
    end: duration,
    write,
  };
}
