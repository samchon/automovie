import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanCut,
  AutoMovieMotionHumanHand,
  AutoMovieMotionHumanPhases,
} from "../../authoring";
import type { AutoMovieMotionHumanHeldTool } from "../../handling/AutoMovieMotionHumanHeldTool";
import { HumanMotionBound } from "../human-refusal-diagnostics/HumanMotionBound";

/** Prepare actuation and return while preserving the displayed tool grip. */
export function prepareHeldToolWorkAction(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanHeldTool.IWorkHeld>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const { tool, side, by, position, squeeze, dwell, release } =
    context.params;
  const phases: IAutoMovieMotionHumanPhases<
    "start" | "approach" | "squeeze" | "actuated" | "release" | "end"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      {
        name: "approach",
        length: position === undefined
          ? 0
          : HumanMotionBound.above(
              "position.seconds",
              position.seconds,
              0,
              "s",
            ),
        fixed: true,
        event: false,
      },
      { name: "squeeze", length: squeeze, fixed: true },
      { name: "actuated", length: dwell, fixed: true },
      { name: "release", length: release, fixed: true },
    ],
  });
  const custody: ReturnType<typeof AutoMovieMotionHumanCustody.move> =
    position === undefined
      ? { success: true as const, value: AutoMovieMotionHumanCustody.carry(context, {
          phases,
          prop: tool,
          sides: [side],
          start: "start",
          end: "end",
        }) }
      : AutoMovieMotionHumanCustody.move(context, {
          phases,
          prop: tool,
          lead: side,
          frame: position.frame,
          path: [{ time: "squeeze", pose: position.pose }],
          ...(position.recourse === undefined ? {} : { recourse: position.recourse }),
          ...(position.upright === undefined ? {} : { upright: position.upright }),
        });
  return AutoMovieMotionHumanAuthoring.prepareResult(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      custody,
      ...(custody.success ? [AutoMovieMotionHumanHand.driveHeld(context, {
        phases,
        prop: tool,
        side,
        by,
        start: "squeeze",
        time: "actuated",
        holdEnd: "release",
        end: "end",
      })] : []),
    ],
    family: "workHeld",
    decisive: "actuated",
    interrupts: AutoMovieMotionHumanCut.table({
      rows: [
        {
          target: "workHeld",
          window: { start: 1, end: 1 },
          keep: ["grip"],
        },
      ],
    }),
  });
}
