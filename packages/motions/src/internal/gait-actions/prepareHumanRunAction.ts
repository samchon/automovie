import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanRun,
  IAutoMovieMotionHumanStep,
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
): IAutoMovieMotionHumanPrepared {
  const base: IAutoMovieMotionHumanStep.IGaitPart =
    AutoMovieMotionHumanStep.gait(context, {
      gait: context.params.pace ?? "run",
    });
  const phases: IAutoMovieMotionHumanPhases<"travel" | "start" | "end"> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [{ name: "travel", length: base.end, fixed: true, event: false }],
    });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    interrupts: RUN_INTERRUPTS,
    yields: GAIT_YIELDS,
    phases,
    base,
    parts: [],
  });
}
