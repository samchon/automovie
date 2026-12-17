import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";
import type { IHumanArmTrajectoryKnotRates } from "../timing/IHumanArmTrajectoryKnotRates";
import { prepareHumanArmKnotPositions } from "../timing/prepareHumanArmKnotPositions";
import { prepareReadHumanArmKnots } from "../timing/prepareReadHumanArmKnots";
import type { IHumanArmTrajectoryReading } from "./IHumanArmTrajectoryReading";
import type { prepareHumanArmTrajectoryEvaluate } from "./prepareHumanArmTrajectoryEvaluate";

/**
 * The reading of an arms' trajectory as it is played back: the knots'
 * interpolant (`prepareReadHumanArmKnots`, the one playback reads) at
 * every instant of the frame grid and read by the trajectory model's own
 * evaluation (`HumanArmTrajectoryEvaluate`) as the optimiser reads its
 * iterates: every motion term at every grid instant, with every site,
 * allowance and base of that instant, and the clearance at and between frame
 * instants. It validates an earlier plan's solution before reusing it.
 * Parameter c: The knots' context.
 * Parameter fineTimes: The frame grid over the same span, its first and last
 * instants the knots'.
 * Parameter evaluate: The full evaluator prepared on that frame grid.
 * Returns: The reader of the reading from each arm's coordinates at each knot
 * and the same bounded knot rates used in playback.
 */
export function prepareReadHumanArmTrajectoryAdmission(
  c: IHumanArmTrajectoryModelContext,
  fineTimes: readonly number[],
  evaluate: ReturnType<typeof prepareHumanArmTrajectoryEvaluate>,
): (
  x: readonly (readonly (readonly number[])[])[],
  rates: IHumanArmTrajectoryKnotRates,
) => IHumanArmTrajectoryReading {
  const read = prepareReadHumanArmKnots(c.times, fineTimes);
  let positions: ReturnType<typeof prepareHumanArmKnotPositions> | undefined;
  return (
    x: readonly (readonly (readonly number[])[])[],
    rates: IHumanArmTrajectoryKnotRates,
  ): IHumanArmTrajectoryReading => {
    const at: number[][][] = read(x, rates);
    return {
      x: at,
      // Reconstruct witnesses on the original clock. A second spline
      // through the grid samples can move an otherwise stationary hand.
      evaluation: evaluate(at, undefined, undefined, (arm) => {
        positions ??= prepareHumanArmKnotPositions(c.times);
        return positions(x[arm]!, rates.velocities[arm]!, rates.accelerations[arm]!);
      }),
    };
  };
}
