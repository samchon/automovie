import type { IAutoMovieMotionHumanFlightTethered, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { ISpan as IPrepareHumanFlightTetherSpan } from "./ISpan";
import type { IElastic as IPrepareHumanFlightTetherElastic } from "./IElastic";
import type { IState as IPrepareHumanFlightTetherState } from "./IState";

export interface ITether {
  measure: IAutoMovieMotionHumanFlightTethered;
  entry: IAutoMovieMotionHumanPosture;
  level: number;
  free: IPrepareHumanFlightTetherSpan["read"];
  first: IPrepareHumanFlightTetherElastic;
  elastic: (state: IPrepareHumanFlightTetherState) => IPrepareHumanFlightTetherElastic;
  recapture: (state: IPrepareHumanFlightTetherState) => number;
  undamped: boolean;
}
