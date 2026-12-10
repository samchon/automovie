import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanStep,
  IAutoMovieMotionHumanWalkParams,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
} from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanStep } from "../../authoring/AutoMovieMotionHumanStep";
import { GAIT_YIELDS } from "../locomotion/GAIT_YIELDS";
import { walkCuts } from "../locomotion/walkCuts";

/** Prepare the authored walk with its footfalls, cuts and available overlays. */
export function prepareHumanWalkAction(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanWalkParams>,
): IAutoMovieMotionHumanPrepared {
  const { phases, base }: IAutoMovieMotionHumanStep.IPreparedWalk =
    AutoMovieMotionHumanStep.prepareWalk(context, context.params);
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    interrupts: walkCuts,
    yields: GAIT_YIELDS,
    phases,
    base,
    parts: [],
  });
}
