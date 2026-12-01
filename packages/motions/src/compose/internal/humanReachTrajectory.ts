import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type { IAutoMovieHumanLimbGoal, IAutoMovieMotionHumanPosture } from "@automovie/interface";
import type { HumanReachTrajectoryRead } from "./HumanReachTrajectoryRead";
import type { IHumanReachTrajectoryHold } from "./IHumanReachTrajectoryHold";
import { humanReachTrajectoryBlend } from "./humanReachTrajectoryBlend";

/*
 * The trajectory of holds as one goal over the action: each hold's read inside
 * it, the blend of two neighbours' reads between them by the later hold's
 * progress (minimum-jerk where it states none), the first read before the
 * first and the last read after the last.
 * Parameter holds: The holds, in clock order, none overlapping.
 * Returns: The goal at a second.
 */
export function humanReachTrajectory(holds: readonly IHumanReachTrajectoryHold[]): HumanReachTrajectoryRead {
  return (
    posture: IAutoMovieMotionHumanPosture,
    seconds: number,
  ): IAutoMovieHumanLimbGoal => {
    if (seconds <= holds[0]!.to) return holds[0]!.read(posture, seconds);
    for (let i: number = 1; i < holds.length; ++i) {
      const hold: IHumanReachTrajectoryHold = holds[i]!;
      if (seconds < hold.from) {
        const last: IHumanReachTrajectoryHold = holds[i - 1]!;
        const u: number = (seconds - last.to) / (hold.from - last.to);
        const share: number =
          hold.progress === undefined
            ? AutoMovieEngineMotionSampling.minimumJerkShare(u)
            : hold.progress(u);
        return humanReachTrajectoryBlend(
          last.read(posture, seconds),
          hold.read(posture, seconds),
          share,
        );
      }
      if (seconds <= hold.to) return hold.read(posture, seconds);
    }
    return holds[holds.length - 1]!.read(posture, seconds);
  };
}
