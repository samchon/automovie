import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import type { AutoMovieMotionHumanFloor } from "../../templates/locomotion/floor/AutoMovieMotionHumanFloor";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";

/**
 * Lower from standing to hands and knees on level ground.
 */
export function floorCrawlDown(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanFloor.ICrawlDown>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const { toPalms, settle, hold }: AutoMovieMotionHumanFloor.ICrawlDown = context.params;
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"lower" | "palms" | "down">> =
    AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: [
        { name: "lower", length: toPalms, fixed: true, event: false },
        { name: "palms", length: settle, fixed: true },
        { name: "down", length: hold ?? 0, fixed: true },
      ],
    });
  if (!clock.success) return clock;
  const phases: IAutoMovieMotionHumanPhases<"start" | "lower" | "palms" | "down" | "end"> = clock.value;
  return AutoMovieMotionHumanAuthoring.prepareResult(context, {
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
    interrupts: defineHumanCuts({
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
