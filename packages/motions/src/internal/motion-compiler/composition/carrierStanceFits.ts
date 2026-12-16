import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { fitCarrierRide } from "./fitCarrierRide";
import { fitCarrierBoard } from "./fitCarrierBoard";
import type { prepareStepBoard } from "../../prepared-tracks/prepareStepBoard";
import type { ICarrierStanceRequest } from "./ICarrierStanceRequest";

/** Use the admitted standing entry directly. Boarding owns its independent support checks. */
export const carrierStanceFits: {
  [Kind in keyof ICarrierStanceRequest]: (
    context: IAutoMovieMotionHumanActionContext,
    phases: IAutoMovieMotionHumanPhases<string>,
    request: ICarrierStanceRequest[Kind],
  ) => ReturnType<typeof prepareStepBoard<string>>;
} = {
  ride: fitCarrierRide,
  board: fitCarrierBoard,
};
