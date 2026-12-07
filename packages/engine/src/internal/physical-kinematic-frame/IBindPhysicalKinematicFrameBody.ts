import type { IAutoMoviePhysicalSimulationInput } from "@automovie/interface";

import type {
  preparePhysicalContactSupportGoals,
} from "../physical-support-planning/preparePhysicalContactSupportGoals";
import type {
  preparePlanPhysicalContactTargets,
} from "../physical-support-planning/preparePlanPhysicalContactTargets";
import type {
  IBindPhysicalKinematicFrameContact,
} from "./IBindPhysicalKinematicFrameContact";

export interface IBindPhysicalKinematicFrameBody {
  body: IAutoMoviePhysicalSimulationInput.IBody;
  supports: ReturnType<
    typeof preparePhysicalContactSupportGoals
  >;
  plan: ReturnType<
    typeof preparePlanPhysicalContactTargets
  >;
  contacts: readonly (readonly IBindPhysicalKinematicFrameContact[])[];
}
