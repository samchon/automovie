import type { HumanArmTrajectory } from "../../../posture/internal/HumanArmTrajectory";
import { HumanArmTrajectoryKnots } from "../../../posture/internal/HumanArmTrajectoryKnots";
import { prepareHumanArmTrajectoryPlayback } from "./prepareHumanArmTrajectoryPlayback";
import type { IHumanArmTrajectoryStretchSolution } from "./IHumanArmTrajectoryStretchSolution";

/**
 * Each arm's trajectory a solve's knots play.
 * Parameter solved: The solve's end.
 * Returns: Each arm's reader, in the problem's order, and the solution.
 */
export function readHumanArmTrajectoryStretchPlayback(solved: IHumanArmTrajectoryStretchSolution): HumanArmTrajectory.ISolved {
  const rates: HumanArmTrajectoryKnots.IRates =
    solved.rates ??
    HumanArmTrajectoryKnots.prepareBounded(solved.context)(solved.x);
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
