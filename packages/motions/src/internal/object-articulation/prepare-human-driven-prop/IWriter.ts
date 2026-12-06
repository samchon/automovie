import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";

import type { Source } from "./Source";

export interface IWriter {
  source: Source;
  span: IAutoMovieMotionHumanPerformanceState.IDrivenPropSpan;
}
