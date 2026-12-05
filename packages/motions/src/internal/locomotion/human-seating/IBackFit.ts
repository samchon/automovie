import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";

import type { IPlanFit as IHumanSeatingPlanFit } from "./IPlanFit";

/**
 * A seat fit and the back material it bears on, if any.
 */
export interface IBackFit {
  seat: IHumanSeatingPlanFit;
  bearing: IAutoMovieMotionHumanContactWindow.IMaterial | undefined;
}
