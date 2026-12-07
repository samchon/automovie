import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";

import type { IHumanObjectWriter } from "./IHumanObjectWriter";

/** The writer state admitted for one prop. */
export interface IHumanObjectSettlement {
  state: IAutoMovieMotionHumanPerformanceState.IPropState;
  all: readonly IHumanObjectWriter[];
  travel: IAutoMovieMotionHumanPerformanceState.IPropState["travel"];
}
