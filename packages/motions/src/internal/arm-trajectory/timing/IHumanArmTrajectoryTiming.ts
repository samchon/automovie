import type {
  IHumanPathParameterizationResult,
} from "../../../posture/internal/IHumanPathParameterizationResult";
import type {
  IHumanPathParameterizationTimed,
} from "../../../posture/internal/IHumanPathParameterizationTimed";

/**
 * A trajectory's timing.
 */
export interface IHumanArmTrajectoryTiming {
  /*
   * How TOPP-RA ended.
   */
  status: IHumanPathParameterizationResult["status"];

  /*
   * Its time map.
   */
  timed: IHumanPathParameterizationTimed;
}
