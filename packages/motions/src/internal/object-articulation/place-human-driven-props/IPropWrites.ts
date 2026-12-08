import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";

import type { State } from "./State";

export interface IPropWrites {
  state: State;
  spans: IAutoMovieMotionHumanPerformanceState.IDrivenPropSpan[];
}
