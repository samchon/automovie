import { prepareHumanArmHermite } from "../../../posture/internal/prepareHumanArmHermite";
import type { IHumanArmTrajectoryKnotRates } from "./IHumanArmTrajectoryKnotRates";
import { prepareHumanArmKnotPositions } from "./prepareHumanArmKnotPositions";
import type { IHumanArmTrajectoryKnotPosition } from "./IHumanArmTrajectoryKnotPosition";

/**
 * Every arm's coordinates at the grid instants: on the knots' own quintics
 * where their rates are given, else on the minimum-jerk spline through the
 * positions.
 * Parameter knots: The knots' seconds.
 * Parameter grid: The grid instants' seconds.
 * Returns: The reader of each arm's coordinates at each grid instant, at each
 * arm's coordinates at each knot and its velocities and accelerations there.
 */
export function prepareReadHumanArmKnots(
  knots: readonly number[],
  grid: readonly number[],
): (
  x: readonly (readonly (readonly number[])[])[],
  rates?: IHumanArmTrajectoryKnotRates,
) => number[][][] {
  const positions: ReturnType<typeof prepareHumanArmKnotPositions> =
    prepareHumanArmKnotPositions(knots);
  return (
    x: readonly (readonly (readonly number[])[])[],
    rates?: IHumanArmTrajectoryKnotRates,
  ): number[][][] =>
    x.map((arm: readonly (readonly number[])[], a: number): number[][] => {
      const curve: (t: number) => IHumanArmTrajectoryKnotPosition =
        rates === undefined
          ? prepareHumanArmHermite(knots, arm)
          : positions(arm, rates.velocities[a]!, rates.accelerations[a]!);
      return grid.map((t: number): number[] => curve(t).coordinates);
    });
}
