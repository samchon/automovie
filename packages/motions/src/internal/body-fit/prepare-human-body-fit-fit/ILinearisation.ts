import type { IAutoMovieMotionHumanSequentialConvex } from "@automovie/interface";

import type { IEvaluation } from "./IEvaluation";

/** One exact reading and its model before the SQP penalty is applied. */
export interface ILinearisation {
  evaluation: IEvaluation;
  atPrice(
    coefficient: number,
  ): IAutoMovieMotionHumanSequentialConvex.IModel<Float64Array>;
}
