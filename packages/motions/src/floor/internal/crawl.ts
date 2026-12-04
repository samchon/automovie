import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanCrawl,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { CRAWL_KINDS } from "../../internal/floor-support/crawl/CRAWL_KINDS";
import { CRAWL_PHASES } from "../../internal/floor-support/crawl/CRAWL_PHASES";
import { CRAWL_CYCLE } from "../../internal/floor-support/crawl/CRAWL_CYCLE";
import { CRAWL_STRIDE } from "../../internal/floor-support/crawl/CRAWL_STRIDE";
import { CRAWL_DUTY } from "../../internal/floor-support/crawl/CRAWL_DUTY";
import { CRAWL_LIFT } from "../../internal/floor-support/crawl/CRAWL_LIFT";
import { CRAWL_KNEE_LIFT } from "../../internal/floor-support/crawl/CRAWL_KNEE_LIFT";
import { CRAWL_HOVER } from "../../internal/floor-support/crawl/CRAWL_HOVER";
import { CRAWL_ARM } from "../../internal/floor-support/crawl/CRAWL_ARM";
import { CRAWL_DOWN } from "../../internal/floor-support/crawl/CRAWL_DOWN";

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
  export const KINDS: typeof CRAWL_KINDS = CRAWL_KINDS;

  /** Each limb's swing start as a fraction of one diagonal cycle. */
  export const PHASES: typeof CRAWL_PHASES = CRAWL_PHASES;

  /** Provisional seconds per cycle at a 0.93 m hip height. */
  export const CYCLE: number = CRAWL_CYCLE;

  /** Provisional stride in thigh lengths. */
  export const STRIDE: number = CRAWL_STRIDE;

  /** Provisional fraction of a cycle a limb bears. */
  export const DUTY: number = CRAWL_DUTY;

  /** Provisional swing height of a hand, metres. */
  export const LIFT: number = CRAWL_LIFT;

  /** Provisional swing height of a knee, metres. */
  export const KNEE_LIFT: number = CRAWL_KNEE_LIFT;

  /** Provisional bear-crawl knee clearance, metres. */
  export const HOVER: number = CRAWL_HOVER;

  /** Provisional shoulder height above a wrist in arm lengths. */
  export const ARM: number = CRAWL_ARM;

  /** Provisional seconds to enter the crawl from kneeling or crouched. */
  export const DOWN: number = CRAWL_DOWN;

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
