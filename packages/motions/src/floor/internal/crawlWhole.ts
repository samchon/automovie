import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";
import { HumanPhysics } from "../../law/internal/HumanPhysics";
import { CrawlData } from "./CrawlData";
import { crawlDown } from "./crawlDown";
import { prepareFloorEntryDown } from "../../compose/floor/floorEntry";
import type { IFloorEntryStart } from "../../compose/floor/floorEntry";

/*
 * The crawl's one primitive over every channel: the way down (`crawlDown`)
 * until the body is down, its hips weighted from the physics window when the
 * hips own it, then the crawl's cycles; entered from the floor, the floor
 * entry's own way down (`floorEntry.down`) into the cycles.
 *
 * Part of `crawl.plan`, which prepares it once per plan.
 * Parameter prepared: What the plan prepared for it.
 * Returns: The plan's `whole`.
 */
export function crawlWhole(
  prepared: crawlWhole.IPrepared,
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
  }: crawlWhole.IPrepared = prepared;
  const write = down === null
    ? prepareFloorEntryDown(
        body,
        entered,
        CrawlData.DOWN,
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
  down: crawlDown.IDown,
  downAt: number,
  window: IAutoMovieMotionHumanBalance.Window,
  crawl: crawlWhole.IPrepared["crawling"],
): IAutoMovieMotionHumanPrimitive["write"] {
  const weight = HumanPhysics.prepareWeightAt(window?.by === "hips" ? window : null);
  return (posture, t): IAutoMovieMotionHumanPosture =>
    t < downAt ? down.write(posture, t, weight(t)) : crawl(posture, t);
}

/*
 * The `whole` of `crawl.plan`, built from what that plan prepared.
 */
export namespace crawlWhole {
  /*
   * What `crawl.plan` prepared for its `whole`.
   */
  export interface IPrepared {
    /*
     * The `duration` `crawl.plan` prepared.
     */
    duration: number;

    /*
     * The `down` `crawl.plan` prepared.
     */
    down: crawlDown.IDown | null;

    /*
     * The `downAt` `crawl.plan` prepared.
     */
    downAt: number;

    /*
     * The `window` `crawl.plan` prepared.
     */
    window: IAutoMovieMotionHumanBalance.Window;

    /*
     * The `crawling` `crawl.plan` prepared.
     */
    crawling: (
      posture: IAutoMovieMotionHumanPosture,
      t: number,
    ) => IAutoMovieMotionHumanPosture;

    /*
     * The `body` `crawl.plan` prepared.
     */
    body: IAutoMovieMotionHumanBody;

    /*
     * The `entered` `crawl.plan` prepared.
     */
    entered: IFloorEntryStart["entered"];

    /*
     * The `clock` `crawl.plan` prepared.
     */
    clock: IAutoMovieMotionClock;

    /*
     * The standing posture the crawl's base holds, its way down written over
     * it.
     */
    standing: IAutoMovieMotionHumanPosture;
  }
}
