import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanCrawl,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { CrawlData } from "../../internal/floor-support/crawl/CrawlData";

/**
 * Travel along the entry heading on hands and knees, hands and feet, or an
 * inchworm.
 */
export namespace crawl {
  /** The action's registered name. */
  export const name = "crawl" as const;

  /** Change to the next act at the end of the crawl. */
  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] = {};

  /** The supported variants. */
  export const KINDS: typeof CrawlData.KINDS = CrawlData.KINDS;

  /** Each limb's swing start as a fraction of one diagonal cycle. */
  export const PHASES: typeof CrawlData.PHASES = CrawlData.PHASES;

  /** Provisional seconds per cycle at a 0.93 m hip height. */
  export const CYCLE: number = CrawlData.CYCLE;

  /** Provisional stride in thigh lengths. */
  export const STRIDE: number = CrawlData.STRIDE;

  /** Provisional fraction of a cycle a limb bears. */
  export const DUTY: number = CrawlData.DUTY;

  /** Provisional swing height of a hand, metres. */
  export const LIFT: number = CrawlData.LIFT;

  /** Provisional swing height of a knee, metres. */
  export const KNEE_LIFT: number = CrawlData.KNEE_LIFT;

  /** Provisional bear-crawl knee clearance, metres. */
  export const HOVER: number = CrawlData.HOVER;

  /** Provisional shoulder height above a wrist in arm lengths. */
  export const ARM: number = CrawlData.ARM;

  /** Provisional seconds to enter the crawl from kneeling or crouched. */
  export const DOWN: number = CrawlData.DOWN;

  /** Prepare the complete crawl base and its contact events. */
  export function prepare(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCrawl.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    const base = AutoMovieMotionHumanBase.crawl(context, context.params);
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases: AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          { name: "crawling", length: base.end, event: false, fixed: true },
        ],
      }),
      base,
      parts: [],
      interrupts,
      ...(context.params.kind === "inchworm" ? {} : { decisive: "down" }),
    });
  }
}
