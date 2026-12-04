import { HumanArmTrajectoryModel } from "../../../posture/internal/HumanArmTrajectoryModel";
import type { IReadHumanArmTrajectoryStretch } from "./IReadHumanArmTrajectoryStretch";
import type { IHumanArmTrajectoryStretchContext } from "./IHumanArmTrajectoryStretchContext";

/**
 * What a solve reads its knots on.
 */
export interface IHumanArmTrajectoryStretchGrid {
  /*
   * The problem on given seconds, in the plan's own reading (mirrored where
   * the plan is).
   */
  reading: IReadHumanArmTrajectoryStretch;

  /*
   * The context builder.
   */
  contextOf: IHumanArmTrajectoryStretchContext;

  /*
   * The frame grid's seconds.
   */
  grid: readonly number[];

  /*
   * The frame grid's context, the admission's reading.
   */
  fine: HumanArmTrajectoryModel.IContext;
}
