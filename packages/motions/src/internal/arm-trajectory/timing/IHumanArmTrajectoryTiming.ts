import type {
  IHumanPathParameterizationResult,
} from "../../path-timing/IHumanPathParameterizationResult";
import type {
  IHumanPathParameterizationTimed,
} from "../../path-timing/IHumanPathParameterizationTimed";

/**
 * A trajectory's timing.
 */
export interface IHumanArmTrajectoryTiming {
  /**
   * How TOPP-RA ended.
   */
  status: IHumanPathParameterizationResult["status"];

  /**
   * Its time map.
   */
  timed: IHumanPathParameterizationTimed;
}
