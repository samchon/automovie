import type { IAutoMovieFitDigitDescent } from "@automovie/interface";

/** Residuals with an optional linearization of the same candidate. */
export interface IDigitTaskDescentReading extends IAutoMovieFitDigitDescent.IReading {
  jacobian?: () => number[][];
}
