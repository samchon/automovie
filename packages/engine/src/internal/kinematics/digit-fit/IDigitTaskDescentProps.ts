import type { IAutoMovieFitDigitDescent } from "@automovie/interface";

/** One descent using the prepared projection and variable resolution. */
export interface IDigitTaskDescentProps extends Omit<
  IAutoMovieFitDigitDescent.IProps,
  "project" | "step"
> {
  /** Apply the secondary correction only after the primary is within tolerance. */
  secondaryAfterPrimary?: boolean;
  /** Skip differentiating a final accepted iterate when the caller discards primaryJacobian. */
  skipFinalJacobian?: boolean;
}
