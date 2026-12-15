import { prepareHumanArmHermite } from "../kinematics/prepareHumanArmHermite";
import type { IHumanArmTrajectoryKnotRates } from "./IHumanArmTrajectoryKnotRates";
import { prepareHumanArmKnotGrid } from "./prepareHumanArmKnotGrid";

/**
 * Prepare every arm's coordinates at the grid instants.
 *
 * They follow the knots' own quintics where the rates are given, else the
 * minimum-jerk spline through the positions.
 *
 * @param knots The knots' seconds.
 * @param grid The grid instants' seconds.
 * @returns The reader of each arm's coordinates at each grid instant, at
 *   each arm's coordinates at each knot and its velocities and accelerations
 *   there.
 */
export function prepareReadHumanArmKnots(
  knots: readonly number[],
  grid: readonly number[],
): (
  x: readonly (readonly (readonly number[])[])[],
  rates?: IHumanArmTrajectoryKnotRates,
) => number[][][] {
  let positions: ReturnType<typeof prepareHumanArmKnotGrid> | undefined;
  let hermite: ReturnType<typeof prepareHumanArmHermite> | undefined;
  return (
    x: readonly (readonly (readonly number[])[])[],
    rates?: IHumanArmTrajectoryKnotRates,
  ): number[][][] =>
    x.map((arm: readonly (readonly number[])[], a: number): number[][] => {
      if (rates !== undefined) {
        positions ??= prepareHumanArmKnotGrid(knots, grid);
        return positions(arm, rates.velocities[a]!, rates.accelerations[a]!);
      }
      const curve: ReturnType<ReturnType<typeof prepareHumanArmHermite>> =
        (hermite ??= prepareHumanArmHermite(knots))(arm);
      return grid.map((t: number): number[] => curve(t).coordinates);
    });
}
