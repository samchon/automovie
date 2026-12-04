import type { IAutoMovieMotionHumanQuadraticProgram } from "@automovie/interface";

import { HUMAN_ARM_CHART_SCALE } from "../kinematics/HUMAN_ARM_CHART_SCALE";
import { HUMAN_ARM_TRAJECTORY_RANGE } from "./HUMAN_ARM_TRAJECTORY_RANGE";
import type { HumanArmTrajectoryModel } from "../../../posture/internal/HumanArmTrajectoryModel";
import { humanArmSwingRadius } from "../../../posture/internal/humanArmSwingRadius";
import { prepareHumanArmBoundedCoordinates } from "./prepareHumanArmBoundedCoordinates";

/*
 * Build the elastic domain rows at one arm's inner waypoint.
 * Parameter c: The trajectory context.
 * Parameter a: The arm.
 * Parameter index: The convex model's mapping from arm, waypoint and free
 * coordinate to a variable.
 * Returns: The reader, at a waypoint, the iterate's arm coordinates there and
 * the exact penalty's weight (the one every other constraint row of the
 * subproblem carries), of the chart-disc row where active and the exact
 * coordinate boxes, each in the tolerance units of
 * `HUMAN_ARM_TRAJECTORY_RANGE`, as the evaluation reads them
 * (`prepareHumanArmTrajectoryRangeExcess`).
 */
export function prepareHumanArmTrajectoryRanges(
  c: Pick<HumanArmTrajectoryModel.IContext, "rest" | "back" | "free" | "bounds">,
  a: number,
  index: (a: number, k: number, f: number) => number,
): (
  k: number,
  v: readonly number[],
  weight: number,
) => IAutoMovieMotionHumanQuadraticProgram.IRow[] {
  const radius: number = humanArmSwingRadius(c, a);
  const bounded: ReturnType<typeof prepareHumanArmBoundedCoordinates> =
    prepareHumanArmBoundedCoordinates(c, a, c.free[a]!);
  return (
    k: number,
    v: readonly number[],
    weight: number,
  ): IAutoMovieMotionHumanQuadraticProgram.IRow[] => {
    const rows: IAutoMovieMotionHumanQuadraticProgram.IRow[] = [];
    const xy: number = Math.hypot(v[0]!, v[1]!);
    if (xy > 0.6 * HUMAN_ARM_CHART_SCALE)
      rows.push({
        key: `r|${a}|${k}`,
        index: [index(a, k, 0), index(a, k, 1)],
        coef: [(HUMAN_ARM_TRAJECTORY_RANGE * v[0]!) / xy, (HUMAN_ARM_TRAJECTORY_RANGE * v[1]!) / xy],
        l: -Infinity,
        u: HUMAN_ARM_TRAJECTORY_RANGE * (radius - xy),
        weight,
      });
    for (const { d, f, low, high } of bounded)
      rows.push({
        key: `b|${a}|${k}|${d}`,
        index: [index(a, k, f)],
        coef: [HUMAN_ARM_TRAJECTORY_RANGE],
        l: HUMAN_ARM_TRAJECTORY_RANGE * (low - v[d]!),
        u: HUMAN_ARM_TRAJECTORY_RANGE * (high - v[d]!),
        weight,
      });
    return rows;
  };
}
