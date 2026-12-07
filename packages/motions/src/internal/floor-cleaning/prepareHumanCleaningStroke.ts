import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanPhases,
} from "../../authoring";
import type {
  AutoMovieMotionHumanUtensilTasks,
} from "../../tasks/AutoMovieMotionHumanUtensilTasks";
import { prepareRepeatGripCut } from "../prop-custody/prepareRepeatGripCut";

/** Share the fixed world course across the entering shaft or handle grips. */
export function prepareHumanCleaningStroke(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanUtensilTasks.IFloorStroke>,
  family: "sweep" | "mop" | "vacuum",
  turn: "swept" | "pushed" | "forward",
  holders: readonly IAutoMovieMotionHumanCustody.IHolder<"start" | "stroke" | typeof turn | "recovered" | "end">[],
): IAutoMovieMotionHumanPrepared {
  const { tool, frame, ready, far, recovered, strokeSeconds, recoverSeconds } =
    context.params;
  const phases: IAutoMovieMotionHumanPhases<"start" | "stroke" | typeof turn | "recovered" | "end"> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "stroke", length: strokeSeconds, fixed: true },
        { name: turn, length: recoverSeconds, fixed: true },
        { name: "recovered", length: 0, fixed: true },
      ],
    });
  const base: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBase.entered(context, { phases });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base,
    parts: [
      AutoMovieMotionHumanCustody.share(
        AutoMovieMotionHumanAuthoring.over(context, [base]),
        {
          phases,
          prop: tool,
          frame,
          holders,
          recourse: [],
          path: [
            { time: "start", pose: ready },
            { time: turn, pose: far },
            { time: "recovered", pose: recovered },
          ],
        },
      ),
    ],
    decisive: turn,
    family,
    interrupts: prepareRepeatGripCut(family),
  });
}
