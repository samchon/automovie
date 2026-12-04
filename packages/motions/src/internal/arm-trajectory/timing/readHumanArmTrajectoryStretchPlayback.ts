import type { HumanArmTrajectory } from "../../../posture/internal/HumanArmTrajectory";
import type { IHumanArmTrajectoryKnotRates } from "./IHumanArmTrajectoryKnotRates";
import { prepareBoundedHumanArmKnotRates } from "./prepareBoundedHumanArmKnotRates";
import { prepareHumanArmTrajectoryPlayback } from "./prepareHumanArmTrajectoryPlayback";
import type { IHumanArmTrajectoryStretchSolution } from "./IHumanArmTrajectoryStretchSolution";

/**
 * Each arm's trajectory a solve's knots play.
 * Parameter solved: The solve's end.
 * Returns: Each arm's reader, in the problem's order, and the solution.
 */
export function readHumanArmTrajectoryStretchPlayback(solved: IHumanArmTrajectoryStretchSolution): HumanArmTrajectory.ISolved {
  const rates: IHumanArmTrajectoryKnotRates =
    solved.rates ??
    prepareBoundedHumanArmKnotRates(solved.context)(solved.x);
  return {
    trajectories: solved.problem.arms.map(
      (
        _: HumanArmTrajectory.IArm,
        a: number,
      ): ReturnType<typeof prepareHumanArmTrajectoryPlayback> =>
        prepareHumanArmTrajectoryPlayback(
          solved.context.setups,
          solved.context.times,
          solved.x,
          a,
          rates,
        ),
    ),
    state: {
      times: [...solved.context.times],
      x: solved.x,
      penalty: solved.penalty,
    },
  };
}
