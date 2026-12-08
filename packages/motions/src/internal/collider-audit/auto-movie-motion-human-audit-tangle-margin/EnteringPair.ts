import type { IEnteringFrame as IAutoMovieMotionHumanAuditTangleMarginEnteringFrame } from "./IEnteringFrame";
import type { IReading as IAutoMovieMotionHumanAuditTangleMarginReading } from "./IReading";

/** The reading of one pair of two frames. */
export type EnteringPair = (
  from: IAutoMovieMotionHumanAuditTangleMarginEnteringFrame,
  to: IAutoMovieMotionHumanAuditTangleMarginEnteringFrame,
) => IAutoMovieMotionHumanAuditTangleMarginReading;
