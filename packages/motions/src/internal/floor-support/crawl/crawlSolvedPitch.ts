import type { IPreparedCrawlPitch } from "./IPreparedCrawlPitch";
import { crawlPitch } from "./crawlPitch";
import {
  prepareHumanFramePoint,
} from "../../../posture/internal/prepareHumanFramePoint";

/*
 * The trunk's pitch that puts the posed shoulders an arm at `ARM` of its length
 * over the wrists and the hip joints a thigh over the knees (`crawlPitch`),
 * with the bones it read.
 *
 * Part of `crawl.plan`, which prepares it once per plan.
 * Parameter prepared: What the plan prepared for it.
 * Returns: The plan's `solved`.
 */
export function crawlSolvedPitch(
  prepared: IPreparedCrawlPitch,
): ReturnType<typeof crawlPitch> {
  const { body, measured, hipY, shoulderY, posed }: IPreparedCrawlPitch =
    prepared;
  return crawlPitch(
    body,
    prepareHumanFramePoint(measured)({ x: 0, y: hipY, z: 0 }),
    shoulderY,
    posed(0)(1, 0),
  );
}
