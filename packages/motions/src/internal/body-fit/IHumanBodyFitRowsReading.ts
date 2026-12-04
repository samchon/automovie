import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { IHumanFitBalanceReading } from "../../posture/internal/IHumanFitBalanceReading";
import type { IHumanFitGoalsReading } from "../../posture/internal/IHumanFitGoalsReading";
import type { IHumanFloorReadingReading } from "../../posture/internal/IHumanFloorReadingReading";

/*
 * A posture's reading for a fit, with its balance when the fit keeps one.
 */
export type IHumanBodyFitRowsReading = IHumanFloorReadingReading &
  IHumanFitGoalsReading &
  IReading2;

interface IReading2 {
  /*
   * Exact source clinical posture used for this reading's resolution/FK; kept
   * unchanged while current Jacobian and final result consume it.
   */
  written: IAutoMovieMotionHumanPosture;

  /*
   * Requested base-of-support reading on these same bones.
   */
  balance?: IHumanFitBalanceReading;
}
