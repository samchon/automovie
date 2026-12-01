import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type { IAutoMovieHumanLimbGoal, IAutoMovieMotionHumanPosture } from "@automovie/interface";
import type { HumanReachTrajectoryRead } from "./HumanReachTrajectoryRead";
import type { IHumanReachTrajectoryHold } from "./IHumanReachTrajectoryHold";
import { prepareHumanReachTrajectoryBlend } from "./humanReachTrajectoryBlend";

/*
 * The trajectory of holds as one goal over the action: each hold's read inside
 * it, the blend of two neighbours' reads between them by the later hold's
 * progress (minimum-jerk where it states none), the first read before the
 * first and the last read after the last.
 * Parameter holds: The holds, in clock order, none overlapping.
 * Returns: The goal at a second.
 */
export function prepareHumanReachTrajectory(holds: readonly IHumanReachTrajectoryHold[]): HumanReachTrajectoryRead {
  const pieces: readonly IPiece[] = holds.flatMap(
    (hold: IHumanReachTrajectoryHold, i: number): IPiece[] => [
      ...(i === 0
        ? []
        : [{ end: hold.from, read: prepareMove(holds[i - 1]!, hold) }]),
      { end: hold.to, read: hold.read },
    ],
  );
  const last: HumanReachTrajectoryRead = holds[holds.length - 1]!.read;
  return (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ): IAutoMovieHumanLimbGoal => {
    for (const { end, read } of pieces) if (t < end) return read(posture, t);
    return last(posture, t);
  };
}

/*
 * The move between two holds: the blend of their reads by the later one's
 * progress.
 */
function prepareMove(
  from: IHumanReachTrajectoryHold,
  to: IHumanReachTrajectoryHold,
): HumanReachTrajectoryRead {
  const start: number = from.to;
  const duration: number = to.from - start;
  const progress: (u: number) => number =
    to.progress ?? AutoMovieEngineMotionSampling.minimumJerkShare;
  const blend: ReturnType<typeof prepareHumanReachTrajectoryBlend> =
    prepareHumanReachTrajectoryBlend();
  return (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ): IAutoMovieHumanLimbGoal =>
    blend(
      from.read(posture, t),
      to.read(posture, t),
      progress((t - start) / duration),
    );
}

/*
 * A piece of the trajectory, a hold or the move into one: its end and its
 * read.
 */
interface IPiece {
  end: number;
  read: HumanReachTrajectoryRead;
}
