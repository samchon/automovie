import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanRun,
  IAutoMovieResult,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
} from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanStep } from "../../authoring/AutoMovieMotionHumanStep";
import { RUN_INTERRUPTS } from "../locomotion/RUN_INTERRUPTS";
import { GAIT_YIELDS } from "../locomotion/GAIT_YIELDS";

/** Prepare running footfalls and the legal end and in-travel cuts. */
export function prepareHumanRunAction(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRun.IParams>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  const run = AutoMovieMotionHumanStep.gait(context, { gait: context.params.pace ?? "run" });
  if (run.value === null) return { ...run, value: null };
  const base = run.value;
  const phases: IAutoMovieMotionHumanPhases<"travel" | "start" | "end"> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [{ name: "travel", length: base.end, fixed: true, event: false }],
    });
  const value = AutoMovieMotionHumanAuthoring.prepare(context, {
    ...(run.success ? { interrupts: RUN_INTERRUPTS, yields: GAIT_YIELDS } : {}),
    phases,
    base,
    parts: [],
  });
  return { ...run, value };
}
