import type {
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanRun,
  IAutoMovieMotionHumanStep,
  IAutoMovieResult,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
} from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanStep } from "../../authoring/AutoMovieMotionHumanStep";
import { prepareHumanSupportedAction } from "../base/prepareHumanSupportedAction";
import { RUN_INTERRUPTS } from "../locomotion/RUN_INTERRUPTS";
import { GAIT_YIELDS } from "../locomotion/GAIT_YIELDS";

/** Prepare running footfalls and the legal end and in-travel cuts. */
export function prepareHumanRunAction(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRun.IParams>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  const run: ReturnType<typeof AutoMovieMotionHumanStep.gait> = AutoMovieMotionHumanStep.gait(context, { gait: context.params.pace ?? "run" });
  if (!run.success && run.value === null) return { ...run, value: null };
  const base: IAutoMovieMotionHumanStep.IGaitPart = run.value!;
  const phases: IAutoMovieMotionHumanPhases<"travel" | "start" | "end"> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [{ name: "travel", length: base.end, fixed: true, event: false }],
    });
  return prepareHumanSupportedAction(context, phases, run, (admitted: IAutoMovieMotionHumanPreparedPart): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> =>
    AutoMovieMotionHumanAuthoring.prepareResult(context, {
      interrupts: RUN_INTERRUPTS, yields: GAIT_YIELDS,
      phases,
      base: admitted,
      parts: [],
    }));
}
