import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
} from "@automovie/interface";

import type { AutoMovieMotionHumanUtensilTasks } from "../../templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks";
import { prepareRepeatGripCut } from "../prop-custody/prepareRepeatGripCut";
import { CLEANING_STROKE } from "./CLEANING_STROKE";

/** Share one world course across the tool's grips, taking them first when asked. */
export function prepareHumanCleaningStroke(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanUtensilTasks.IFloorStroke>,
  family: "sweep" | "mop" | "vacuum",
  turn: "swept" | "pushed" | "forward",
  holders: readonly Pick<IAutoMovieMotionHumanCustody.IHolder, "side" | "site">[],
  approachSeconds?: number,
): ReturnType<typeof CLEANING_STROKE> {
  const { tool, frame, ready, far, recovered, strokeSeconds, recoverSeconds }: AutoMovieMotionHumanUtensilTasks.IFloorStroke =
    context.params;
  return CLEANING_STROKE(context, {
    timing: {
      phases: [
        ...(approachSeconds === undefined
          ? []
          : [{ name: "approach" as const, length: approachSeconds, fixed: true }]),
        { name: "stroke", length: strokeSeconds, fixed: true },
        { name: turn, length: recoverSeconds, fixed: true },
        { name: "recovered", length: 0, fixed: true },
      ],
    },
    operands: [
      {
        type: "custodyShare",
        props: {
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
        },
      },
    ],
    decisive: turn,
    family,
    interrupts: prepareRepeatGripCut(family),
  });
}
