import type { IProblem as IHumanArmTrajectoryProblem } from "../human-arm-trajectory/IProblem";
import type { IHumanArmTrajectoryStretchGrid } from "./IHumanArmTrajectoryStretchGrid";
import type { IHumanArmTrajectoryStretchKnots } from "./IHumanArmTrajectoryStretchKnots";
import { prepareKnottedHumanArmTrajectoryContext } from "./prepareKnottedHumanArmTrajectoryContext";

/**
 * The problem and its context on given knots.
 * Parameter on: The grid.
 * Parameter knots: The knots' grid indices.
 * Returns: The knots.
 */
export function placeHumanArmTrajectoryKnots(
  grid: IHumanArmTrajectoryStretchGrid,
  knots: number[],
): IHumanArmTrajectoryStretchKnots {
  const problem: IHumanArmTrajectoryProblem = grid.reading(
    knots.map((g: number): number => grid.grid[g]!),
  );
  return {
    knots,
    problem,
    context: prepareKnottedHumanArmTrajectoryContext(grid, knots, problem),
  };
}
