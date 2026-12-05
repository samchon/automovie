
import type { IHumanArmTrajectoryKnotRates } from "../timing/IHumanArmTrajectoryKnotRates";
import {
  prepareHumanArmTrajectoryContext,
} from "../prepareHumanArmTrajectoryContext";
import { prepareHumanArmTrajectoryEvaluate } from "./prepareHumanArmTrajectoryEvaluate";
import type { IProblem as IHumanArmTrajectoryProblem } from "../human-arm-trajectory/IProblem";
import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";
import type { IEvaluation as IHumanArmTrajectoryModelEvaluation } from "../human-arm-trajectory-model/IEvaluation";

/**
 * The prepared inputs and verdict shared by admission and fallback.
 */
export interface IHumanArmLaidTrajectoryRead {
  /**
   * The input in the frame the context was prepared in.
   */
  readonly problem: IHumanArmTrajectoryProblem;

  /**
   * The context builder.
   */
  of: ReturnType<typeof prepareHumanArmTrajectoryContext>;

  /**
   * The context at the trajectory's waypoints, the frame grid of the span.
   */
  readonly context: IHumanArmTrajectoryModelContext;

  /**
   * The all-waypoint evaluator on this exact context and pace.
   */
  readonly evaluate: ReturnType<typeof prepareHumanArmTrajectoryEvaluate>;

  /**
   * The trajectory's coordinates at those waypoints, each arm's.
   */
  x: number[][][];

  /**
   * The bounded rates given to the returned trajectory reader.
   */
  rates?: IHumanArmTrajectoryKnotRates;

  /**
   * The model's reading of the trajectory there; absent for a stretch cut from a
   * refused trajectory (`HumanArmTrajectory.solve`), which is solved from that
   * trajectory alone.
   */
  evaluation?: IHumanArmTrajectoryModelEvaluation;
}
