import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCrawl,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { noHumanMotionValue } from "../human-refusal-diagnostics/noHumanMotionValue";

/**
 * Crawl along the entry heading for a whole number of cycles.
 */
export function floorCrawl(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCrawl.IParams>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  const crawling = AutoMovieMotionHumanBase.crawl(context, context.params);
  if (crawling.value === null) return noHumanMotionValue(crawling);
  const base: typeof crawling.value = crawling.value;
  return AutoMovieMotionHumanAuthoring.prepareResult(context, {
    phases: AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "crawling", length: base.end, fixed: true, event: false },
      ],
    }),
    base: crawling,
    parts: [],
    interrupts: {},
    ...(crawling.success && context.params.kind !== "inchworm" ? { decisive: "down" } : {}),
  });
}
