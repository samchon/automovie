import type {
  IAutoMovieMotionHumanFlightTethered,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { IFlightTetherElastic } from "./IFlightTetherElastic";
import type { IFlightTetherSpan } from "./IFlightTetherSpan";
import type { IFlightTetherState } from "./IFlightTetherState";

/** The prepared tethered fall: free fall, elastic spans and recapture. */
export interface IFlightTether {
  measure: IAutoMovieMotionHumanFlightTethered;
  entry: IAutoMovieMotionHumanPosture;
  level: number;
  free: IFlightTetherSpan["read"];
  first: IFlightTetherElastic;
  elastic: (state: IFlightTetherState) => IFlightTetherElastic;
  recapture: (state: IFlightTetherState) => number;
  undamped: boolean;
  /** Last admissible elapsed second before an authored trajectory passes the floor. */
  limit?: number;
}
