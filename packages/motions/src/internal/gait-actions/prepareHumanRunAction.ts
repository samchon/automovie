import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanRun,
  IAutoMovieMotionHumanStep,
} from "@automovie/interface";
import { AutoMovieMotionHumanStep } from "../../authoring/AutoMovieMotionHumanStep";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import {
  AutoMovieMotionHumanAuthoring,
} from "../../authoring/AutoMovieMotionHumanAuthoring";
import { RUN_INTERRUPTS } from "../../compose/locomotion/RUN_INTERRUPTS";
import { RUN_YIELDS } from "../../compose/locomotion/RUN_YIELDS";

/** Prepare running footfalls and the legal end and in-travel cuts. */
export function prepareHumanRunAction(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRun.IParams>,
): IAutoMovieMotionHumanPrepared {
  const base: IAutoMovieMotionHumanStep.IGaitPart =
    AutoMovieMotionHumanStep.gait(context, {
      gait: context.params.pace ?? "run",
    });
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [{ name: "travel", length: base.end, fixed: true, event: false }],
  });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    interrupts: RUN_INTERRUPTS,
    yields: RUN_YIELDS,
    phases,
    base,
    parts: [],
  });
}
