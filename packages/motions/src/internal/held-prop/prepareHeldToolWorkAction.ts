import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import type { AutoMovieMotionHumanHeldTool } from "../../templates/interaction/handling/AutoMovieMotionHumanHeldTool";
import { HELD_TOOL_WORK } from "./HELD_TOOL_WORK";

/** Bring the tool to its working pose, if one is given, and work its joint there. */
export function prepareHeldToolWorkAction(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanHeldTool.IWorkHeld>,
): ReturnType<typeof HELD_TOOL_WORK> {
  const { tool, side, by, position, squeeze, dwell, release }: AutoMovieMotionHumanHeldTool.IWorkHeld =
    context.params;
  return HELD_TOOL_WORK(context, {
    timing: {
      phases: [
        {
          name: "approach",
          length: position === undefined ? 0 : position.seconds,
          fixed: true,
          event: false,
        },
        { name: "squeeze", length: squeeze, fixed: true },
        { name: "actuated", length: dwell, fixed: true },
        { name: "release", length: release, fixed: true },
      ],
    },
    groups: [[
      position === undefined
        ? {
            type: "custodyCarry",
            props: { prop: tool, sides: [side], start: "start", end: "end" },
          }
        : {
            type: "custodyMove",
            props: {
              prop: tool,
              lead: side,
              frame: position.frame,
              path: [{ time: "squeeze", pose: position.pose }],
              ...(position.recourse === undefined ? {} : { recourse: position.recourse }),
              ...(position.upright === undefined ? {} : { upright: position.upright }),
            },
          },
    ]],
    operands: [
      {
        type: "handDriveHeld",
        props: {
          prop: tool,
          side,
          by,
          start: "squeeze",
          time: "actuated",
          holdEnd: "release",
          end: "end",
        },
      },
    ],
  });
}
