import type { IAutoMovieFitDigitDescent } from "@automovie/interface";

import type { IDigitTaskDescentReading } from "./IDigitTaskDescentReading";

/** One descent using the prepared projection and variable resolution. */
export interface IDigitTaskDescentProps extends Omit<
  IAutoMovieFitDigitDescent.IProps,
  "project" | "step" | "read"
> {
  read: (x: readonly number[]) => IDigitTaskDescentReading;

  /** Apply the secondary correction only after the primary is within tolerance. */
  secondaryAfterPrimary?: boolean;
}
