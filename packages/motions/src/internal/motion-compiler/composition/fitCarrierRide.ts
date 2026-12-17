import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { prepareStandPart } from "../../foot-support/prepareStandPart";
import type { ICarrierStanceRequest } from "./ICarrierStanceRequest";

/** The caller has already checked both feet on the carrier. */
export function fitCarrierRide(
  context: IAutoMovieMotionHumanActionContext,
  phases: IAutoMovieMotionHumanPhases<string>,
  request: ICarrierStanceRequest["ride"],
): ReturnType<typeof prepareStandPart> {
  return prepareStandPart(context, { end: phases.end, ...request });
}
