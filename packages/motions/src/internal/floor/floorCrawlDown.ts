import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import type { AutoMovieMotionHumanFloor } from "../../templates/locomotion/floor/AutoMovieMotionHumanFloor";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { prepareFloorBase } from "./prepareFloorBase";

/** Lowers onto the knees, plants the palms and settles on all fours. */
export function floorCrawlDown(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanFloor.ICrawlDown>,
): ReturnType<typeof prepare> {
  const { toPalms, settle, hold }: AutoMovieMotionHumanFloor.ICrawlDown =
    context.params;
  return prepare(context, {
    timing: {
      phases: [
        { name: "lower", length: toPalms, fixed: true, event: false },
        { name: "palms", length: settle, fixed: true },
        { name: "down", length: hold ?? 0, fixed: true },
      ],
    },
    operands: [
      AutoMovieMotionHumanBase.crawlDown({
        start: "lower",
        palms: "palms",
        end: "down",
      }),
    ],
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

const prepare: ReturnType<typeof prepareFloorBase> =
  prepareFloorBase("crawlDown");
