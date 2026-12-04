import type { IAutoMovieMotionHumanArmTrajectory } from "@automovie/interface";

import { HumanArmTrajectoryModel } from "../../../posture/internal/HumanArmTrajectoryModel";
import { prepareEncodeHumanArm } from "../../../posture/internal/prepareEncodeHumanArm";

/*
 * A trajectory's arms at a context's waypoints as coordinates, its first and
 * returned last waypoint the context's rest and back.
 * Parameter c: The context.
 * Returns: The reader of each arm's coordinates at each waypoint from each arm's
 * laid trajectory.
 */
export function prepareTraceHumanArmWaypoints(
  c: HumanArmTrajectoryModel.IContext,
): (
  trajectory: readonly IAutoMovieMotionHumanArmTrajectory.Trajectory[],
) => number[][][] {
  const returned: number = c.open ? c.n : c.n - 1;
  const encoders = c.setups.map(prepareEncodeHumanArm);
  const ranges = c.setups.map((_, a) =>
    HumanArmTrajectoryModel.prepareRanged(c, a),
  );
  return (
    trajectory: readonly IAutoMovieMotionHumanArmTrajectory.Trajectory[],
  ): number[][][] =>
    trajectory.map(
      (
        reader: IAutoMovieMotionHumanArmTrajectory.Trajectory,
        a: number,
      ): number[][] =>
        c.times.map((t: number, k: number): number[] =>
          k === 0
            ? [...c.rest[a]!]
            : k === returned
              ? [...c.back[a]!]
              : ranges[a]!(encoders[a]!(reader(t))),
        ),
    );
}
