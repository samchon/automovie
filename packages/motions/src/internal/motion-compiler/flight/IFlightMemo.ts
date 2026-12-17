import type {
  IAutoMovieMotionFlightBounce,
  IAutoMovieMotionFlightContinuation,
  IAutoMovieMotionFlightLaunch,
  IAutoMovieMotionFlightPlane,
} from "@automovie/interface";

import type { IFlightGeneration } from "./IFlightGeneration";
import type { IFlightImpact } from "./IFlightImpact";
import type { IFlightLaunch } from "./IFlightLaunch";

/** Owned by one bind only. Entries require a matching revision as well as object identity. */
export interface IFlightMemo {
  /** An immutable launch supplies all free-flight inputs. */
  launches?: Map<IAutoMovieMotionFlightLaunch, IFlightGeneration<IAutoMovieMotionFlightLaunch, null, IFlightLaunch>>;

  /** A plane can meet multiple balls in one scene. */
  impacts?: Map<IFlightLaunch, Map<IAutoMovieMotionFlightPlane,
    IFlightGeneration<IAutoMovieMotionFlightPlane, IFlightLaunch, IFlightImpact | null>>>;

  /** The same ball and surface can be evaluated with alternative responses. */
  continuations?: Map<IFlightImpact, Map<IAutoMovieMotionFlightBounce,
    IFlightGeneration<IAutoMovieMotionFlightBounce, IFlightImpact, IAutoMovieMotionFlightContinuation>>>;
}
