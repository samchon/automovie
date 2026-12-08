import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";

import type { IHumanAuditInterval } from "./IHumanAuditInterval";

/** A solver contact episode treated as bearing in the audit. */
export interface IHumanAuditSolverContact extends IHumanAuditInterval {
  part: IAutoMovieMotionHumanContactWindow["part"];
  support: IAutoMovieMotionHumanContactWindow.ISupport;
}
