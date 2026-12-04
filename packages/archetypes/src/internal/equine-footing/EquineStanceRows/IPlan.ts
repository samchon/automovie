import type { AutoMovieArchetypeEquineStanceCue } from "../../../animals/AutoMovieArchetypeEquineStanceCue";
import * as EquineBodyPose from "../../equine-body-placement/EquineBodyPose";

import type { IState } from "./IState";
import type { IEvent } from "./IEvent";

/**
 * One response planned from a state.
 */
export interface IPlan {
  /*
   * The response.
   */
  cue: AutoMovieArchetypeEquineStanceCue.Cue;

  /*
   * The state it starts from.
   */
  start: IState;

  /*
   * The state it ends in; the start itself for a response that returns.
   */
  end: IState;

  /*
   * The shares the stance solves at admission.
   */
  keys: readonly number[];

  /*
   * Its support events.
   */
  events: readonly IEvent[];

  /*
   * The pose at a share.
   */
  goal(share: number): EquineBodyPose.IGoal;

  /** The entry and exit both keep the goal at share one. */
  fixedGoal?: true;

  /*
   * The pose at a second into the hold, for a response that moves while held,
   * such as an air's leaps; absent, the hold keeps the pose at share 1.
   */
  hold?(t: number): EquineBodyPose.IGoal;
}
