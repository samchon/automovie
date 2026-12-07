import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type {
  IHumanFitBalanceReading,
} from "../balance/IHumanFitBalanceReading";

export interface IReading2 {
  /**
   * Exact source clinical posture used for this reading's resolution/FK; kept
   * unchanged while current Jacobian and final result consume it.
   */
  written: IAutoMovieMotionHumanPosture;

  /**
   * Requested base-of-support reading on these same bones.
   */
  balance?: IHumanFitBalanceReading;
}
