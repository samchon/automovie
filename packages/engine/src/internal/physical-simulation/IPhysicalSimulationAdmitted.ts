import type {
  IAutoMoviePhysicalSimulationInput,
} from "@automovie/interface";

import type {
  IAutoMovieEnginePhysicalBinding,
} from "../../physics/IAutoMovieEnginePhysicalBinding";

/** An admitted simulation input and its coupled-target schedule. */
export interface IPhysicalSimulationAdmitted {
  owned: IAutoMoviePhysicalSimulationInput.IInput;
  schedule: IAutoMovieEnginePhysicalBinding.ICoupledTargetSchedule | undefined;
}
