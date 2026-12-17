import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCrabWalk,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { prepareFloorBase } from "./prepareFloorBase";

/** Settles chest up onto the hands and feet and walks to the place. */
export function floorCrabWalk(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCrabWalk.IParams>,
): ReturnType<typeof prepare> {
  const { clock, operation }: ReturnType<
    typeof AutoMovieMotionHumanBase.prepareCrabWalk
  > = AutoMovieMotionHumanBase.prepareCrabWalk(context.params);
  return prepare(context, {
    timing: { ...clock, names: { end: "arrived" } },
    operands: [operation],
    interrupts: defineHumanCuts({
      rows: [
        {
          target: "getUp",
          window: { start: "settled", end: 1 },
          blend: "deliberate",
        },
      ],
    }),
  });
}

const prepare: ReturnType<typeof prepareFloorBase> = prepareFloorBase("crawl");
