import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import type { AutoMovieMotionHumanCarrying } from "../../templates/interaction/carrying/AutoMovieMotionHumanCarrying";
import { INTERRUPTS } from "./INTERRUPTS";
import { RIGID_CARRY } from "./RIGID_CARRY";

/** Step round to a heading while both hands keep a prop before the body. */
export function prepareHumanCarryTurn(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanCarrying.ITurn>,
): ReturnType<typeof RIGID_CARRY> {
  const { prop, facing, seconds, hold = 0 }: AutoMovieMotionHumanCarrying.ITurn =
    context.params;
  return RIGID_CARRY(context, {
    timing: {
      phases: [
        { name: "travel", length: seconds, fixed: true, event: false },
        { name: "arrive", length: hold, fixed: true },
      ],
    },
    groups: [[
      {
        type: "stepLocomote",
        props: { mode: "walk", facing, turn: "step", start: "travel", end: "arrive" },
      },
      {
        type: "custodyCarry",
        props: { prop, sides: ["left", "right"], start: "start", end: "end" },
      },
    ]],
    interrupts: INTERRUPTS,
  });
}
