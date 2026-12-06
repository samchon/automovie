import type { IEvaluation as IHumanArmTrajectoryModelEvaluation } from "../../arm-trajectory/human-arm-trajectory-model/IEvaluation";
import type { IFitted as IHumanLimbPairFitted } from "./IFitted";

/**
 * A pair whose arms' own fits stand: prescribed, apart, or clear together.
 */
export interface ISolvedStanding {
  /**
   * Whether the arms meet and need the coupled solve.
   */
  coupled: false;

  /**
   * The pair fitted.
   */
  fitted: IHumanLimbPairFitted;

  /**
   * The two-arm model's reading of the pair, where an assessment asked for it.
   */
  reading?: IHumanArmTrajectoryModelEvaluation;
}
