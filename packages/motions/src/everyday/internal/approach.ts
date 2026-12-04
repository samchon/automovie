import type {
  AutoMovieMotionHumanActionName,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanApproach,
} from "@automovie/interface";

import {
  WALK_APPROACH_CLEARANCE,
} from "../../internal/locomotion/WALK_APPROACH_CLEARANCE";
import { WALK_APPROACH_HORIZON } from "../../internal/locomotion/WALK_APPROACH_HORIZON";
import { WALK_APPROACH_LAG } from "../../internal/locomotion/WALK_APPROACH_LAG";
import {
  WALK_APPROACH_REST_MOVE,
} from "../../internal/locomotion/WALK_APPROACH_REST_MOVE";
import {
  WALK_APPROACH_REST_STEP,
} from "../../internal/locomotion/WALK_APPROACH_REST_STEP";
import {
  WALK_APPROACH_REST_TURN,
} from "../../internal/locomotion/WALK_APPROACH_REST_TURN";
import { WALK_YIELDS } from "../../internal/locomotion/WALK_YIELDS";
import { planWalkApproach } from "../../compose/locomotion/planWalkApproach";
import { walkCuts } from "../../internal/locomotion/walkCuts";

/*
 * Register the common chest-relative approach with the walk's cuts and yields.
 */
export namespace approach {
  export const name: AutoMovieMotionHumanActionName = "approach";

  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] =
    walkCuts;

  export const yields: IAutoMovieMotionHumanActionLaw["yields"] = WALK_YIELDS;

  export const CLEARANCE: number = WALK_APPROACH_CLEARANCE;
  export const HORIZON: number = WALK_APPROACH_HORIZON;
  export const REST_STEP: number = WALK_APPROACH_REST_STEP;
  export const REST_MOVE: number = WALK_APPROACH_REST_MOVE;
  export const REST_TURN: number = WALK_APPROACH_REST_TURN;
  export const BEND: number = WALK_APPROACH_CLEARANCE;
  export const LAG: number = WALK_APPROACH_LAG;

  export function plan(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanApproach.IParams>,
  ): IAutoMovieMotionHumanActionPlan {
    return planWalkApproach(context);
  }
}
