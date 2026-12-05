import {
  AutoMovieEngineMath,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";
import type { IEquineHeadReachBars } from "./IEquineHeadReachBars";
import type { IEquineHeadReachTurn } from "./IEquineHeadReachTurn";
import { pitchedEquineHeadReach } from "./pitchedEquineHeadReach";

import type { IEquineHeadTrajectoryRadii } from "./IEquineHeadTrajectoryRadii";
import type { IEquineHeadTrajectoryObstacle } from "./IEquineHeadTrajectoryObstacle";
import type { EquineHeadTrajectoryTurnReader } from "./EquineHeadTrajectoryTurnReader";
import { prepareLegEquineHeadTrajectory } from "./prepareLegEquineHeadTrajectory";

/**
 * Plan against the currently displayed bars and obstacles. Each candidate
 * samples its two prepared quaternion curves for the checks and, if admitted,
 * the final pose read.
 */
export function planEquineHeadTrajectory(
  bars: IEquineHeadReachBars,
  radii: IEquineHeadTrajectoryRadii,
  start: IEquineHeadReachTurn,
  goal: IEquineHeadReachTurn,
  obstacles: readonly IEquineHeadTrajectoryObstacle[],
): EquineHeadTrajectoryTurnReader {
  const direct: EquineHeadTrajectoryTurnReader = prepareLegEquineHeadTrajectory(start, goal);
  if (obstacles.length === 0) return direct;
  const clearance: (turnAt: EquineHeadTrajectoryTurnReader) => IClearance =
    prepareClearance(bars, radii, obstacles.map(prepareObstacle));
  let best: IClearance = clearance(direct);
  if (best.gap >= 0) return direct;
  for (const dip of DIPS) {
    const via: IEquineHeadReachTurn = pitchedEquineHeadReach(
      bars,
      dip,
      dip / 2,
    );
    const first: EquineHeadTrajectoryTurnReader = prepareLegEquineHeadTrajectory(start, via);
    const second: EquineHeadTrajectoryTurnReader = prepareLegEquineHeadTrajectory(via, goal);
    const path: EquineHeadTrajectoryTurnReader = (share: number): IEquineHeadReachTurn =>
      share <= 0.5 ? first(2 * share) : second(2 * share - 1);
    const clear: IClearance = clearance(path);
    if (clear.gap >= 0) return path;
    if (clear.gap > best.gap) best = clear;
  }
  throw new RangeError(
    `No head trajectory clears the other body: the best still passes ${-best.gap} m into its ${best.where}`,
  );
}

/**
 * A trajectory's least clearance from every obstacle over its checked shares, its
 * end allowed to touch: negative where it passes into one.
 */
function prepareClearance(
  bars: IEquineHeadReachBars,
  radii: IEquineHeadTrajectoryRadii,
  obstacles: readonly IPreparedObstacle[],
): (turnAt: EquineHeadTrajectoryTurnReader) => IClearance {
  const along: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    bars.head,
    {
      x: 0,
      y: 1,
      z: 0,
    },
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
  return (turnAt: EquineHeadTrajectoryTurnReader): IClearance => {
    let least: IClearance = { gap: Infinity, where: "" };
    for (let k: number = 0; k <= CHECKS; k++) {
      const share: number = k / CHECKS;
      const turn: IEquineHeadReachTurn = turnAt(share);
      const poll: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        bars.root,
        AutoMovieEngineQuaternion.rotateVector(turn.neck, neckOffset),
      );
      const tip: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        poll,
        AutoMovieEngineQuaternion.rotateVector(turn.head, muzzleOffset),
      );
      const allowance: number = k === CHECKS ? TOUCH : 0;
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

/**
 * Bind the current obstacle before checking the neck and head at each share.
 */
function prepareObstacle(obstacle: IEquineHeadTrajectoryObstacle): IPreparedObstacle {
  if (obstacle.kind === "solid") {
    // Godot's convex polygon shape builds its hull in _setup and reuses it
    // for segment queries. This reader belongs to the current obstacle pose.
    const distance: AutoMovieEnginePhysics.ISegmentDistance =
      AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(obstacle.shape)(
        ORIGIN,
      );
    return {
      id: obstacle.id,
      gap: (
        from: IAutoMovieVector3,
        to: IAutoMovieVector3,
        radius: number,
      ): number => distance(from, to) - radius,
    };
  }
  return {
    id: obstacle.id,
    gap: (
      from: IAutoMovieVector3,
      to: IAutoMovieVector3,
      radius: number,
    ): number =>
      AutoMovieEngineMath.closestPointsBetweenSegments(
        from,
        to,
        obstacle.from,
        obstacle.to,
      ).distance -
      radius -
      obstacle.radius,
  };
}

/**
 * The model's own frame, in which the obstacles are placed.
 */
const ORIGIN: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/**
 * The neck and head dips a trajectory may pass through, degrees of neck pitch, the
 * head pitching half as far: authored candidates, the direct path first.
 */
const DIPS: readonly number[] = [15, 30, 45, 60, 75];

/**
 * The shares at which a trajectory is checked for clearance, end shares included.
 */
const CHECKS: number = 12;

/**
 * The clearance a trajectory may close to at its end, metres: a touching reach
 * meets its target there.
 */
const TOUCH: number = 1e-3;

/** One current obstacle's signed separation from a moving capsule. */
interface IPreparedObstacle {
  id: string;
  gap(from: IAutoMovieVector3, to: IAutoMovieVector3, radius: number): number;
}

/**
 * A trajectory's least clearance and where it is least.
 */
interface IClearance {
  /**
   * Metres; negative where the trajectory passes into a bar.
   */
  gap: number;

  /**
   * The bar, the moving bar and the share.
   */
  where: string;
}
