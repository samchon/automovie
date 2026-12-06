import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";

import type { IPlant as IHumanSupportStepPlantsPlant } from "./IPlant";

/**
 * What the assignment gives: each foot's plants in time order and the walk's
 * contacts, each plant's with the support it bears on.
 */
export interface IAssigned {
  left: IHumanSupportStepPlantsPlant[];
  right: IHumanSupportStepPlantsPlant[];
  contacts: IAutoMovieMotionHumanContactWindow[];
}
