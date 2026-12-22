import type {
  IAutoMovieMotionPropLaunch as Launch,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IGoalTrack } from "../human-goals/IGoalTrack";

export interface IReleaseSwing {
  /** One track per hand, the lead hand first. */
  readonly tracks: readonly IGoalTrack[];
  /** What the swing lets go, absent for a mimed throw. */
  readonly release?: {
    readonly row: Reader.IAction;
    readonly prop: string;
    /** The film seconds at which the delivery starts and ends. */
    readonly delivery: number;
    readonly time: number;
    readonly sphere?: Launch.ISphere;
    /** The turn in flight that the aim settled. */
    readonly attitude?: Launch["attitude"];
  };
}
