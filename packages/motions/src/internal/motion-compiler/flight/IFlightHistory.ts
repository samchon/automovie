import type {
  IAutoMovieMotionFlightBounce,
  IAutoMovieMotionFlightContinuation,
  IAutoMovieMotionFlightLaunch,
  IAutoMovieMotionFlightPlane,
} from "@automovie/interface";

import type { IFlightGeneration } from "./IFlightGeneration";
import type { IFlightImpact } from "./IFlightImpact";
import type { IFlightLaunch } from "./IFlightLaunch";

/** Accepted ball trajectories by requested command occurrence. */
export interface IFlightHistory {
  /** Release curves independent of the support. */
  launches?: Map<string, IFlightGeneration<IAutoMovieMotionFlightLaunch, null, IFlightLaunch>>;

  /** Bound contacts, including proven misses. */
  impacts?: Map<string, IFlightGeneration<IAutoMovieMotionFlightPlane, IFlightLaunch, IFlightImpact | null>>;

  /** Rebounds owned by the same incoming contact. */
  continuations?: Map<string, IFlightGeneration<IAutoMovieMotionFlightBounce, IFlightImpact, IAutoMovieMotionFlightContinuation>>;
}
