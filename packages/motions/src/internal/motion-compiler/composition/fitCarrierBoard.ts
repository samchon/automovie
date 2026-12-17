import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { prepareStepBoard } from "../../prepared-tracks/prepareStepBoard";
import type { ICarrierStanceRequest } from "./ICarrierStanceRequest";

/** Boarding validates the two moving targets and the transfer window. */
export function fitCarrierBoard(
  context: IAutoMovieMotionHumanActionContext,
  phases: IAutoMovieMotionHumanPhases<string>,
  request: ICarrierStanceRequest["board"],
): ReturnType<typeof prepareStepBoard<string>> {
  return prepareStepBoard(context, { ...request, phases });
}
