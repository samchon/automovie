import type { IAutoMovieMotionHumanComposition } from "@automovie/interface";

import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import type { HeldToolWorkPhase } from "./HeldToolWorkPhase";

/** Hold the displayed grip and keep it across a repeated work cut. */
export const HELD_TOOL_WORK_POLICY: IAutoMovieMotionHumanComposition<HeldToolWorkPhase>["policy"] = {
  family: "workHeld",
  decisive: "actuated",
  interrupts: defineHumanCuts({
    rows: [
      {
        target: "workHeld",
        window: { start: 1, end: 1 },
        keep: ["grip"],
      },
    ],
  }),
};
