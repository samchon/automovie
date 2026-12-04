import type { IPreparedCrawl } from "./IPreparedCrawl";
import type {
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import { prepareFloorEntryDescent } from "../prepareFloorEntryDescent";
import { CRAWL_DOWN } from "./CRAWL_DOWN";
import type { ICrawlDescentInput } from "./ICrawlDescentInput";
import { HumanPhysics } from "../../../law/internal/HumanPhysics";

/*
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

/* The standing entry's descent and stride, with hip balance on its window. */
function prepareDescent(
  down: ICrawlDescentInput,
  downAt: number,
  window: IAutoMovieMotionHumanBalance.Window,
  crawl: IPreparedCrawl["crawling"],
): IAutoMovieMotionHumanPrimitive["write"] {
  const weight = HumanPhysics.prepareWeightAt(
    window?.by === "hips" ? window : null,
  );
  return (posture, t): IAutoMovieMotionHumanPosture =>
    t < downAt ? down.write(posture, t, weight(t)) : crawl(posture, t);
}
