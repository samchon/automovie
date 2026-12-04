import type { HumanArmTrajectory } from "../../../posture/internal/HumanArmTrajectory";
import { HumanArmTrajectoryModel } from "../../../posture/internal/HumanArmTrajectoryModel";
import { windowHumanArmTrajectoryContext } from "../kinematics/windowHumanArmTrajectoryContext";
import type { IHumanArmTrajectoryStretchGrid } from "./IHumanArmTrajectoryStretchGrid";

/**
 * The context of knots at grid instants. Every knot is an instant of the
 * fine grid, read on the same law there, so the fine context already holds
 * each knot's geometry, sites and allowances: its window
 * (`HumanArmTrajectoryContext.window`) reads them instead of building them
 * again. A window whose last waypoint changes its reference arm is built
 * afresh.
 * Parameter grid: The grid.
 * Parameter knots: The knots' grid indices.
 * Parameter problem: The problem on the knots.
 * Returns: The knots' context.
 */
export function prepareKnottedHumanArmTrajectoryContext(
  grid: IHumanArmTrajectoryStretchGrid,
  knots: readonly number[],
  problem: HumanArmTrajectory.IProblem,
): HumanArmTrajectoryModel.IContext {
  return (
    windowHumanArmTrajectoryContext(grid.fine, knots, grid.fine.still) ??
    grid.contextOf(problem, grid.fine)
  );
}
