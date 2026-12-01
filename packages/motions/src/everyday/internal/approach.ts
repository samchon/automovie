import type {
  AutoMovieMotionHumanActionName,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanApproach,
} from "@automovie/interface";

import { AutoMovieMotionHumanStep } from "../../authoring/AutoMovieMotionHumanStep";
import { walk } from "../../compose/locomotion/walk";
import { walkApproach } from "../../compose/locomotion/walkApproach";
import { walkApproachChest } from "../../compose/locomotion/walkApproach";
import { walkCuts } from "../../compose/locomotion/walkCuts";

/*
 * Register the common chest-relative approach with the walk's cuts and yields.
 */
export namespace approach {
  export const name: AutoMovieMotionHumanActionName = "approach";

  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] =
    walkCuts;

  export const yields: IAutoMovieMotionHumanActionLaw["yields"] = walk.yields;

  export const CLEARANCE: number = walkApproach.CLEARANCE;
  export const HORIZON: number = walkApproach.HORIZON;
  export const REST_STEP: number = walkApproach.REST_STEP;
  export const REST_MOVE: number = walkApproach.REST_MOVE;
  export const REST_TURN: number = walkApproach.REST_TURN;
  export const BEND: number = walkApproach.CLEARANCE;
  export const LAG: number = walkApproach.LAG;
  export const chest: typeof walkApproachChest = walkApproachChest;

  export function plan(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanApproach.IParams>,
  ): IAutoMovieMotionHumanActionPlan {
    return AutoMovieMotionHumanStep.approach(context, context.params);
  }
}
