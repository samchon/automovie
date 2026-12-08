import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import type { AutoMovieMotionHumanFloor } from "../../floor/AutoMovieMotionHumanFloor";

/**
 * Lower from standing to hands and knees on level ground.
 */
export function floorCrawlDown(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanFloor.ICrawlDown>,
): IAutoMovieMotionHumanPrepared {
  const { toPalms, settle, hold }: AutoMovieMotionHumanFloor.ICrawlDown = context.params;
  const phases: IAutoMovieMotionHumanPhases<"start" | "lower" | "palms" | "down" | "end"> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "lower", length: toPalms, fixed: true, event: false },
        { name: "palms", length: settle, fixed: true },
        { name: "down", length: hold ?? 0, fixed: true },
      ],
    });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.crawlDown(context, {
      phases,
      start: "lower",
      palms: "palms",
      end: "down",
    }),
    parts: [],
    family: "crawlDown",
    decisive: "down",
    interrupts: AutoMovieMotionHumanCut.table({
      rows: [
        {
          target: "crawl",
          window: { start: "down", end: 1 },
          blend: "deliberate",
        },
      ],
    }),
  });
}
