import type { IHumanPathParameterizationTimed } from "../../motion-compiler/timing/IHumanPathParameterizationTimed";
import type { IHumanArmTrajectoryKnotRates } from "./IHumanArmTrajectoryKnotRates";

export interface IHumanArmTrajectoryTimed {
  success: true;
  timed: IHumanPathParameterizationTimed;
  /** Rates of the original quintic sampled by the time map. */
  rates: IHumanArmTrajectoryKnotRates;
  /** The geometric path coordinate of every station, from zero to one. */
  parameter: readonly number[];
}
