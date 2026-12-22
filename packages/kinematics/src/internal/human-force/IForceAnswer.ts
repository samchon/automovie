import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IGaitPlan } from "../human-gait/IGaitPlan";
import type { IGaitStance } from "../human-gait/IGaitStance";
import type { IPreparedTopple } from "./IPreparedTopple";

/** What a body does under the forces on it. Seconds count from the action's start. */
export interface IForceAnswer {
  /** The stance that the plan starts in. */
  readonly entry: IGaitStance;

  /** The way on the feet: whole for a body that stays up, until the base breaks for one that goes down. */
  readonly plan: IGaitPlan;

  /** How the body goes down after the plan, null for one that stays up. */
  readonly fall: IForceAnswer.IFall | null;
}

/** Companion types of {@link IForceAnswer}. */
export namespace IForceAnswer {
  export interface IFall {
    /** The level unit direction that it goes down in. */
    readonly direction: IAutoMovieVector3;

    /** The turn about the feet from the second that the base breaks. */
    readonly topple: IPreparedTopple;
  }
}
