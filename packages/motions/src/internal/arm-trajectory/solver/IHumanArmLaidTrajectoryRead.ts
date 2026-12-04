import type { HumanArmTrajectory } from "../../../posture/internal/HumanArmTrajectory";
import type { IHumanArmTrajectoryKnotRates } from "../timing/IHumanArmTrajectoryKnotRates";
import { HumanArmTrajectoryModel } from "../../../posture/internal/HumanArmTrajectoryModel";
import {
  prepareHumanArmTrajectoryContext,
} from "../../../posture/internal/prepareHumanArmTrajectoryContext";
import { prepareHumanArmTrajectoryEvaluate } from "./prepareHumanArmTrajectoryEvaluate";

/**
 * The prepared inputs and verdict shared by admission and fallback.
 */
export interface IHumanArmLaidTrajectoryRead {
  /*
   * The input in the frame the context was prepared in.
   */
  readonly problem: HumanArmTrajectory.IProblem;

  /*
   * The context builder.
   */
  of: ReturnType<typeof prepareHumanArmTrajectoryContext>;

  /*
   * The context at the trajectory's waypoints, the frame grid of the span.
   */
  readonly context: HumanArmTrajectoryModel.IContext;

  /*
   * The all-waypoint evaluator on this exact context and pace.
   */
  readonly evaluate: ReturnType<typeof prepareHumanArmTrajectoryEvaluate>;

  /*
   * The trajectory's coordinates at those waypoints, each arm's.
   */
  x: number[][][];

  /*
   * The bounded rates given to the returned trajectory reader.
   */
  rates?: IHumanArmTrajectoryKnotRates;

  /*
   * The model's reading of the trajectory there; absent for a stretch cut from a
   * refused trajectory (`HumanArmTrajectory.solve`), which is solved from that
   * trajectory alone.
   */
  evaluation?: HumanArmTrajectoryModel.IEvaluation;
}
