import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";

import type { IPlanFit as IHumanSeatingPlanFit } from "./IPlanFit";

export interface IBackFit {
  seat: IHumanSeatingPlanFit;
  bearing: IAutoMovieMotionHumanContactWindow.IMaterial | undefined;
}
