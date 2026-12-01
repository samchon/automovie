import type {
  AutoMovieMotionHumanActionName,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanApproach,
} from "@automovie/interface";

import { AutoMovieMotionHumanStep } from "../../authoring/AutoMovieMotionHumanStep";
import { walk } from "../../compose/locomotion/walk";
import { walkApproachChest } from "../../compose/locomotion/walkApproach";
import { walkCuts } from "../../compose/locomotion/walkCuts";
import { WALK_APPROACH_CLEARANCE } from "../../compose/locomotion/walkApproach";
import { WALK_APPROACH_HORIZON } from "../../compose/locomotion/walkApproach";
import { WALK_APPROACH_REST_STEP } from "../../compose/locomotion/walkApproach";
import { WALK_APPROACH_REST_MOVE } from "../../compose/locomotion/walkApproach";
import { WALK_APPROACH_REST_TURN } from "../../compose/locomotion/walkApproach";
import { WALK_APPROACH_LAG } from "../../compose/locomotion/walkApproach";

/*
 * Register the common chest-relative approach with the walk's cuts and yields.
 */
export namespace approach {
  export const name: AutoMovieMotionHumanActionName = "approach";

  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] =
    walkCuts;

  export const yields: IAutoMovieMotionHumanActionLaw["yields"] = walk.yields;

  export const CLEARANCE: number = WALK_APPROACH_CLEARANCE;
  export const HORIZON: number = WALK_APPROACH_HORIZON;
  export const REST_STEP: number = WALK_APPROACH_REST_STEP;
  export const REST_MOVE: number = WALK_APPROACH_REST_MOVE;
  export const REST_TURN: number = WALK_APPROACH_REST_TURN;
  export const BEND: number = WALK_APPROACH_CLEARANCE;
  export const LAG: number = WALK_APPROACH_LAG;
  export const chest: typeof walkApproachChest = walkApproachChest;

  export function plan(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanApproach.IParams>,
  ): IAutoMovieMotionHumanActionPlan {
    return AutoMovieMotionHumanStep.approach(context, context.params);
  }
}
