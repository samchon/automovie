import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCrawl,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";

/**
 * Crawl along the entry heading for a whole number of cycles.
 */
export function floorCrawl(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCrawl.IParams>,
): IAutoMovieMotionHumanPrepared {
  const base: ReturnType<typeof AutoMovieMotionHumanBase.crawl> =
    AutoMovieMotionHumanBase.crawl(context, context.params);
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases: AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "crawling", length: base.end, fixed: true, event: false },
      ],
    }),
    base,
    parts: [],
    interrupts: {},
    ...(context.params.kind === "inchworm" ? {} : { decisive: "down" }),
  });
}
