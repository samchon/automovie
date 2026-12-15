import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanRun,
  IAutoMovieMotionHumanStep,
  IAutoMovieResult,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
} from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanStep } from "../../primitives/human/authoring/foot/AutoMovieMotionHumanStep";
import { prepareHumanSupportedAction } from "../base/prepareHumanSupportedAction";
import { GAIT_YIELDS } from "../locomotion/GAIT_YIELDS";
import { RUN_INTERRUPTS } from "../locomotion/RUN_INTERRUPTS";
import { withContactWarnings } from "../partner-contact/withContactWarnings";

/** Prepare running footfalls and the legal end and in-travel cuts. */
export function prepareHumanRunAction(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRun.IParams>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  const run: ReturnType<typeof AutoMovieMotionHumanStep.gait> = AutoMovieMotionHumanStep.gait(
    context,
    { gait: context.params.pace ?? "run" },
  );
  if (!run.success && run.value === null) return { ...run, value: null };
  const base: IAutoMovieMotionHumanStep.IGaitPart = run.value!;
  const clock: IAutoMovieResult<IAutoMovieMotionHumanPhases<"travel" | "start" | "end">, IAutoMovieMotionError, null> =
    AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: [{ name: "travel", length: base.end, fixed: true, event: false }],
    });
  if (!clock.success)
    return withContactWarnings({
      ...clock,
      errors: run.success ? clock.errors : [...run.errors, ...clock.errors],
    }, run);
  const phases: IAutoMovieMotionHumanPhases<"travel" | "start" | "end"> = clock.value;
  return prepareHumanSupportedAction(
    context,
    phases,
    clock.warnings === undefined
      ? run
      : withContactWarnings({ ...run, warnings: clock.warnings }, run),
    (admitted: IAutoMovieMotionHumanPreparedPart): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> =>
      AutoMovieMotionHumanAuthoring.prepareResult(context, {
        interrupts: RUN_INTERRUPTS,
        yields: GAIT_YIELDS,
        phases,
        base: admitted,
        parts: [],
      }),
  );
}
