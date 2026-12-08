import type { IEvaluation as IHumanArmTrajectoryModelEvaluation } from "../../arm-trajectory/human-arm-trajectory-model/IEvaluation";

/**
 * Observe the returned two-arm fit during this static posture request. In
 * analytic mode a trial that needs the general optimiser returns its direct
 * result and reports that result's residual for the caller to reject.
 */
export interface Assessment {
  /**
   * Read the complete native model at the returned pair. Consume the
   * evaluation during the call if a stable observation is needed.
   */
  inspect(reading: Readonly<IHumanArmTrajectoryModelEvaluation>): void;
  /**
   * Only certified ordinary analytic branches can win a speculative trial.
   */
  analytic: boolean;
}
