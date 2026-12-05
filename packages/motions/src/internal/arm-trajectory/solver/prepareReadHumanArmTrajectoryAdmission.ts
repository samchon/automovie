import type { IHumanArmTrajectoryKnotRates } from "../timing/IHumanArmTrajectoryKnotRates";
import { prepareReadHumanArmKnots } from "../timing/prepareReadHumanArmKnots";
import type { IHumanArmTrajectoryReading } from "./IHumanArmTrajectoryReading";
import type { prepareHumanArmTrajectoryEvaluate } from "./prepareHumanArmTrajectoryEvaluate";
import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";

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
  return (
    x: readonly (readonly (readonly number[])[])[],
    rates: IHumanArmTrajectoryKnotRates,
  ): IHumanArmTrajectoryReading => {
    const at: number[][][] = read(x, rates);
    return {
      x: at,
      evaluation: evaluate(at),
    };
  };
}
