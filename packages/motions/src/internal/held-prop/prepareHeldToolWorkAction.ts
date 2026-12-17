import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartHandDriveHeld,
  IAutoMovieMotionHumanPhases,
  IAutoMovieResult,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanPhases,
} from "../../primitives/human/authoring";
import type { AutoMovieMotionHumanHeldTool } from "../../templates/interaction/handling/AutoMovieMotionHumanHeldTool";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { HELD_TOOL_CARRIED_WORK } from "./HELD_TOOL_CARRIED_WORK";
import { HELD_TOOL_MOVED_WORK } from "./HELD_TOOL_MOVED_WORK";
import type { HeldToolWorkPhase } from "./HeldToolWorkPhase";

/** Prepare actuation and return while preserving the displayed tool grip. */
export function prepareHeldToolWorkAction(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanHeldTool.IWorkHeld>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const { tool, side, by, position, squeeze, dwell, release } =
    context.params;
  const approach: ReturnType<typeof admitHumanNumericRange> | undefined = position === undefined
    ? undefined
    : admitHumanNumericRange("position.seconds", position.seconds, {
        kind: "range",
        minimum: 0,
        maximum: null,
        open: "minimum",
        unit: "s",
      });
  if (approach?.success === false) return approach;
  const clock: IAutoMovieResult<IAutoMovieMotionHumanPhases<
    "start" | HeldToolWorkPhase | "end"
  >, IAutoMovieMotionError, null> =
    AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: [
        {
          name: "approach",
          length: approach?.value ?? 0,
          fixed: true,
          event: false,
        },
        { name: "squeeze", length: squeeze, fixed: true },
        { name: "actuated", length: dwell, fixed: true },
        { name: "release", length: release, fixed: true },
      ],
    });
  if (!clock.success) return withContactWarnings(clock, approach);
  const phases: IAutoMovieMotionHumanPhases<"start" | HeldToolWorkPhase | "end"> = clock.value;
  const drive: IAutoMovieMotionHumanPartHandDriveHeld<"start" | HeldToolWorkPhase | "end"> = {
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
  };
  return withContactWarnings(position === undefined
    ? HELD_TOOL_CARRIED_WORK(context, {
        clocks: [phases],
        operands: [
          {
            type: "custodyCarry",
            props: { prop: tool, sides: [side], start: "start", end: "end" },
          },
          drive,
        ],
      })
    : HELD_TOOL_MOVED_WORK(context, {
        clocks: [phases],
        operands: [
          {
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
          drive,
        ],
      }), approach, clock);
}
