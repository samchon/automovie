import type { IAutoMovieMotionHumanArmTrajectory } from "@automovie/interface";

import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";
import type { ISolved as IHumanArmTrajectorySolved } from "../human-arm-trajectory/ISolved";
import type { IHumanArmTrajectoryKnotRates } from "../timing/IHumanArmTrajectoryKnotRates";
import type { prepareBoundedHumanArmKnotRates } from "../timing/prepareBoundedHumanArmKnotRates";
import { prepareHumanArmTrajectoryPlayback } from "../timing/prepareHumanArmTrajectoryPlayback";

/**
 * A trajectory admitted on its frame grid as the plan: each arm's playback of
 * its coordinates at every frame, its knot rates bounded once for all arms,
 * and the solution at no penalty.
 *
 * Parameter c: The action's geometry on the trajectory's frame grid.
 * Parameter bounded: The knot rates' bound on that grid.
 * Returns: The plan, at each arm's coordinates at every frame of the grid.
 */
export function prepareHumanArmTrajectorySolved(
  c: IHumanArmTrajectoryModelContext,
  bounded: ReturnType<typeof prepareBoundedHumanArmKnotRates>,
): (
  x: number[][][],
  rates?: IHumanArmTrajectoryKnotRates,
) => IHumanArmTrajectorySolved {
  return (
    x: number[][][],
    rates: IHumanArmTrajectoryKnotRates = bounded(x),
  ): IHumanArmTrajectorySolved => {
    return {
      nativeRates: rates,
      trajectories: x.map(
        (
          _: number[][],
          a: number,
        ): IAutoMovieMotionHumanArmTrajectory.Trajectory =>
          prepareHumanArmTrajectoryPlayback(c.setups, c.times, x, a, rates),
      ),
      state: { times: [...c.times], x, penalty: 0 },
    };
  };
}
