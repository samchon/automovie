import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionMovementEntity,
} from "@automovie/interface";

import type { IJerkProfile } from "../path-timing/IJerkProfile";

export interface IEntityClock {
  readonly source: Context.IData<IAutoMovieMotionMovementEntity>;
  readonly start: number;
  readonly end: number;
  readonly instants: readonly IAutoMovieMotionEntityPlan.IInstant[];
  readonly channels: readonly IEntityClock.IChannel[];
  readonly path?: IEntityClock.IMove;
}

export namespace IEntityClock {
  export interface IChannel {
    readonly link: string;
    readonly initial: number;
    readonly moves: readonly IMove[];
  }
  export interface IMove {
    readonly start: number;
    readonly end: number;
    readonly from: number;
    readonly to: number;
    readonly shape:
      | { type: "linear" | "minimum-jerk" }
      | { type: "jerk-limited"; profile: IJerkProfile }
      | { type: "trapezoid"; ramp: number; peak: number }
      | { type: "braked" }
      | { type: "damped"; frequency: number };
  }
}
