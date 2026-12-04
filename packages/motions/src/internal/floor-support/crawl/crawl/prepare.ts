import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanCrawl, IAutoMovieMotionHumanPrepared } from "@automovie/interface";
import { AutoMovieMotionHumanAuthoring } from "../../../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../../../authoring/AutoMovieMotionHumanPhases";

import { interrupts as crawlInterrupts } from "./interrupts";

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
    interrupts: crawlInterrupts,
    ...(context.params.kind === "inchworm" ? {} : { decisive: "down" }),
  });
}
