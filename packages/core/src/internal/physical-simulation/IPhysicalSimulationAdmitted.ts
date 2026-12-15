import type {
  IAutoMoviePhysicalSimulationInput,
} from "@automovie/interface";

import type {
  IAutoMovieCorePhysicalBinding,
} from "../../physics/constraint/IAutoMovieCorePhysicalBinding";

/** An admitted simulation input and its coupled-target schedule. */
export interface IPhysicalSimulationAdmitted {
  owned: IAutoMoviePhysicalSimulationInput.IInput;
  schedule: IAutoMovieCorePhysicalBinding.ICoupledTargetSchedule | undefined;
}
