import type { IAutoMovieFitDigitDescent } from "@automovie/interface";

/** One descent using the prepared projection and variable resolution. */
export interface IDigitTaskDescentProps extends Omit<
  IAutoMovieFitDigitDescent.IProps,
  "project" | "step"
> {
  /** Apply the secondary correction only after the primary is within tolerance. */
  secondaryAfterPrimary?: boolean;

  /** Variable convergence threshold, independent of projection and differencing. */
  convergenceStep?: (jacobian: readonly (readonly number[])[]) => number;
}
