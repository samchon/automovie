import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPartCustodyShare,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring";
import type {
  AutoMovieMotionHumanUtensilTasks,
} from "../../templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { humanValidationFailure } from "../human-refusal-diagnostics/humanValidationFailure";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { prepareRepeatGripCut } from "../prop-custody/prepareRepeatGripCut";
import type { CleaningStrokeInstant } from "./CleaningStrokeInstant";
import { prepareCleaningStroke } from "./prepareCleaningStroke";

/** Share one world course across the shaft or handle grips. */
export function prepareHumanCleaningStroke(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanUtensilTasks.IFloorStroke>,
  family: "sweep" | "mop" | "vacuum",
  turn: "swept" | "pushed" | "forward",
  holders: readonly IAutoMovieMotionHumanCustody.IHolder<"start" | "stroke" | typeof turn | "recovered" | "end">[],
  approachSeconds?: number,
): ReturnType<typeof prepareCleaningStroke> {
  const { tool, frame, ready, far, recovered, strokeSeconds, recoverSeconds } =
    context.params;
  for (const [axis, value] of [
    ...(approachSeconds === undefined ? [] : [["approachSeconds", approachSeconds] as const]),
    ["strokeSeconds", strokeSeconds],
    ["recoverSeconds", recoverSeconds],
  ] as const) {
    const duration: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
      axis,
      value,
      { kind: "range", minimum: 0, maximum: null, unit: "s", open: "minimum" },
    );
    if (!duration.success)
      return humanValidationFailure(context, duration.errors);
  }
  const timed: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"approach" | "stroke" | typeof turn | "recovered">> =
    AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: [
        ...(approachSeconds === undefined ? [] : [
          { name: "approach" as const, length: approachSeconds, fixed: true },
        ]),
        { name: "stroke", length: strokeSeconds, fixed: true },
        { name: turn, length: recoverSeconds, fixed: true },
        { name: "recovered", length: 0, fixed: true },
      ],
    });
  if (!timed.success) return timed;
  const share: IAutoMovieMotionHumanPartCustodyShare<CleaningStrokeInstant> = {
    type: "custodyShare",
    get props(): IAutoMovieMotionHumanPartCustodyShare<CleaningStrokeInstant>["props"] {
      return {
        prop: tool,
        frame,
        ...(approachSeconds === undefined
          ? { holders, recourse: [] }
          : {
              approach: "together" as const,
              holders: holders.map((holder) => ({ ...holder, start: "stroke" as const })),
              recourse: ["lean", "lower"] as const,
            }),
        path: [
          { time: "stroke", pose: ready },
          { time: turn, pose: far },
          { time: "recovered", pose: recovered },
        ],
      };
    },
  };
  return withContactWarnings(
    prepareCleaningStroke(context, {
      clocks: [timed.value],
      operands: [share],
      decisive: turn,
      family,
      interrupts: prepareRepeatGripCut(family),
    }),
    timed,
  );
}
