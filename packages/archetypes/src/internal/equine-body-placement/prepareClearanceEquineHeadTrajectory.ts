import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { UP } from "../world-axes/UP";
import { EQUINE_HEAD_TRAJECTORY_CHECKS } from "./EQUINE_HEAD_TRAJECTORY_CHECKS";
import { EQUINE_HEAD_TRAJECTORY_TOUCH } from "./EQUINE_HEAD_TRAJECTORY_TOUCH";
import type { EquineHeadTrajectoryTurnReader } from "./EquineHeadTrajectoryTurnReader";
import type { IEquineHeadReachBars } from "./IEquineHeadReachBars";
import type { IEquineHeadReachTurn } from "./IEquineHeadReachTurn";
import type { IEquineHeadTrajectoryClearance } from "./IEquineHeadTrajectoryClearance";
import type { IEquineHeadTrajectoryPreparedObstacle } from "./IEquineHeadTrajectoryPreparedObstacle";
import type { IEquineHeadTrajectoryRadii } from "./IEquineHeadTrajectoryRadii";

/**
 * Prepare a trajectory's least clearance from every obstacle over its checked
 * shares, its end allowed to touch: negative where it passes into one.
 * @param bars The current neck and head bars.
 * @param radii The neck and head capsule radii.
 * @param obstacles The bound obstacles.
 * @returns The clearance of a trajectory.
 */
export function prepareClearanceEquineHeadTrajectory(
  bars: IEquineHeadReachBars,
  radii: IEquineHeadTrajectoryRadii,
  obstacles: readonly IEquineHeadTrajectoryPreparedObstacle[],
): (turnAt: EquineHeadTrajectoryTurnReader) => IEquineHeadTrajectoryClearance {
  const along: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    bars.head,
    UP,
  );
  const nose: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
    bars.poll,
    along,
    bars.muzzle - radii.head,
  );
  const neckOffset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    bars.poll,
    bars.root,
  );
  const muzzleOffset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    nose,
    bars.poll,
  );
  return (
    turnAt: EquineHeadTrajectoryTurnReader,
  ): IEquineHeadTrajectoryClearance => {
    let least: IEquineHeadTrajectoryClearance = { gap: Infinity, where: "" };
    for (let k: number = 0; k <= EQUINE_HEAD_TRAJECTORY_CHECKS; k++) {
      const share: number = k / EQUINE_HEAD_TRAJECTORY_CHECKS;
      const turn: IEquineHeadReachTurn = turnAt(share);
      const poll: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        bars.root,
        AutoMovieEngineQuaternion.rotateVector(turn.neck, neckOffset),
      );
      const tip: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        poll,
        AutoMovieEngineQuaternion.rotateVector(turn.head, muzzleOffset),
      );
      const allowance: number =
        k === EQUINE_HEAD_TRAJECTORY_CHECKS ? EQUINE_HEAD_TRAJECTORY_TOUCH : 0;
      for (const obstacle of obstacles) {
        const neck: number =
          obstacle.gap(bars.root, poll, radii.neck) + allowance;
        const head: number = obstacle.gap(poll, tip, radii.head) + allowance;
        if (neck < least.gap)
          least = {
            gap: neck,
            where: `${obstacle.id} with the neck at share ${share}`,
          };
        if (head < least.gap)
          least = {
            gap: head,
            where: `${obstacle.id} with the head at share ${share}`,
          };
      }
    }
    return least;
  };
}
