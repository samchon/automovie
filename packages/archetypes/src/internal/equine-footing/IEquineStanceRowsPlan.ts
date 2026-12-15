import type { AutoMovieArchetypeEquineStanceCue } from "../../animals/equine/AutoMovieArchetypeEquineStanceCue";
import type { IEquineBodyPoseGoal } from "../equine-body-placement/IEquineBodyPoseGoal";
import type { IEquineStanceRowsEvent } from "./IEquineStanceRowsEvent";
import type { IEquineStanceRowsState } from "./IEquineStanceRowsState";

/**
 * One response planned from a state.
 */
export interface IEquineStanceRowsPlan {
  /**
   * The response.
   */
  cue: AutoMovieArchetypeEquineStanceCue.Cue;

  /**
   * The state it starts from.
   */
  start: IEquineStanceRowsState;

  /**
   * The state it ends in; the start itself for a response that returns.
   */
  end: IEquineStanceRowsState;

  /**
   * The shares the stance solves at admission.
   */
  keys: readonly number[];

  /**
   * Its support events.
   */
  events: readonly IEquineStanceRowsEvent[];

  /**
   * The pose at a share.
   */
  goal(share: number): IEquineBodyPoseGoal;

  /** The entry and exit both keep the goal at share one. */
  fixedGoal?: true;

  /**
   * The pose at a second into the hold, for a response that moves while held,
   * such as an air's leaps; absent, the hold keeps the pose at share 1.
   */
  hold?(t: number): IEquineBodyPoseGoal;
}
