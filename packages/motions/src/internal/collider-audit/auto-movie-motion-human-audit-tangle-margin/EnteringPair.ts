import type { Target } from "../../body-kinematics/auto-movie-motion-human-audit-tangle-model/Target";
import type { IEnteringFrame as IAutoMovieMotionHumanAuditTangleMarginEnteringFrame } from "./IEnteringFrame";
import type { IReading as IAutoMovieMotionHumanAuditTangleMarginReading } from "./IReading";

/** One directed pair, with optional target readers local to this frame reading. */
export type EnteringPair = (
  from: IAutoMovieMotionHumanAuditTangleMarginEnteringFrame,
  to: IAutoMovieMotionHumanAuditTangleMarginEnteringFrame,
  placed?: Target[],
) => IAutoMovieMotionHumanAuditTangleMarginReading;
