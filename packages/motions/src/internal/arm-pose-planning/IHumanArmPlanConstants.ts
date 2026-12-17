import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { prepareArmRetry } from "../arm-trajectory/solver/prepareArmRetry";

/** Values that are invariant over a prepared arm plan. */
export interface IHumanArmPlanConstants {
  /** The rejected native arm routes of this partner contact only. */
  retry?: ReturnType<typeof prepareArmRetry>;

  /** The stationary posture beneath the planned arms. */
  prefix?: IAutoMovieMotionHumanPosture;

  /** One unchanging goal on the stationary posture. */
  steady?: true;
}
