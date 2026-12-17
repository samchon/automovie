import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import type { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import type { AutoMovieMotionHumanFloor } from "../../templates/locomotion/floor/AutoMovieMotionHumanFloor";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { compileFloorCrawlDown } from "./compileFloorCrawlDown";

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
  return compileFloorCrawlDown(context, {
    clocks: [phases],
    operands: [
      {
        type: "crawlDown",
        props: {
          start: "lower",
          palms: "palms",
          end: "down",
        },
      },
    ],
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
