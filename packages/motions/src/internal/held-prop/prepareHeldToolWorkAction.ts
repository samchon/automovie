import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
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
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Prepare actuation and return while preserving the displayed tool grip. */
export function prepareHeldToolWorkAction(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanHeldTool.IWorkHeld>,
): IAutoMovieMotionHumanPrepared {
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
          : AutoMovieMotionHumanRefusal.Bound.above(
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
  const custody: IAutoMovieMotionHumanPreparedPart =
    position === undefined
      ? AutoMovieMotionHumanCustody.carry(context, {
          phases,
          prop: tool,
          sides: [side],
          start: "start",
          end: "end",
        })
      : AutoMovieMotionHumanCustody.move(context, {
          phases,
          prop: tool,
          lead: side,
          frame: position.frame,
          path: [{ time: "squeeze", pose: position.pose }],
          ...(position.recourse === undefined ? {} : { recourse: position.recourse }),
          ...(position.upright === undefined ? {} : { upright: position.upright }),
        });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      custody,
      AutoMovieMotionHumanHand.driveHeld(context, {
        phases,
        prop: tool,
        side,
        by,
        start: "squeeze",
        time: "actuated",
        holdEnd: "release",
        end: "end",
      }),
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
