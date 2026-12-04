import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanApproach,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanStep,
} from "@automovie/interface";
import { AutoMovieMotionHumanStep } from "../../authoring/AutoMovieMotionHumanStep";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import {
  AutoMovieMotionHumanAuthoring,
} from "../../authoring/AutoMovieMotionHumanAuthoring";
import { walkCuts } from "../../compose/locomotion/walkCuts";
import { WALK_YIELDS } from "../../compose/locomotion/WALK_YIELDS";

/** Prepare the route and contacts to the authored approach gap. */
export function prepareHumanApproachAction(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanApproach.IParams>,
): IAutoMovieMotionHumanPrepared {
  const base: IAutoMovieMotionHumanStep.IGaitPart =
    AutoMovieMotionHumanStep.approach(context, context.params);
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [{ name: "travel", length: base.end, fixed: true, event: false }],
  });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    interrupts: walkCuts,
    yields: WALK_YIELDS,
    decisive: "arrive",
    phases,
    base,
    parts: [],
  });
}
