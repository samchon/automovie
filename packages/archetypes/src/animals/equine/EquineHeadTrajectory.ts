import {
  AutoMovieEngineMath,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { EquineHeadReach } from "./EquineHeadReach";

/*
 * The head channel's trajectory from one carriage of the neck and head to another,
 * planned around another body.
 *
 * The neck is the bar from its root to the poll and the head the bar from the
 * poll to the muzzle's end, each a capsule of its drawn radius. A trajectory runs
 * straight from the start turns to the goal turns, each bar's turn slerped by
 * the share, when that path keeps both bars clear of every bar of the other
 * body, and of its barrel's own solid, at `CHECKS` shares; otherwise it passes through the first of the
 * authored dips (`DIPS`, the carriage `EquineHeadReach.pitched` gives) whose
 * two legs, start to dip over the first half and dip to goal over the second,
 * keep them clear. No trajectory clears, and it refuses. It is the head's
 * counterpart of planning an arm's trajectory around obstacles: closed-form legs,
 * chosen from a short authored list by an exact segment-distance test.
 */
export namespace EquineHeadTrajectory {
  /*
   * A part of the other body in this animal's model space: a round bar as a
   * capsule's segment and radius, or the barrel as its own solid.
   */
  export type IObstacle = IBarObstacle | ISolidObstacle;

  /*
   * A round bar of the other body.
   */
  export interface IBarObstacle {
    /*
     * The discriminator.
     */
    kind: "bar";

    /*
     * The bar's part id.
     */
    id: string;

    /*
     * One end.
     */
    from: IAutoMovieVector3;

    /*
     * The other end.
     */
    to: IAutoMovieVector3;

    /*
     * The radius.
     */
    radius: number;
  }

  /*
   * The other body's barrel, its hull placed in this animal's model space.
   */
  export interface ISolidObstacle {
    /*
     * The discriminator.
     */
    kind: "solid";

    /*
     * The part id.
     */
    id: string;

    /*
     * The solid.
     */
    shape: IAutoMoviePhysicalShape;
  }

  /*
   * The neck's and head's drawn radii.
   */
  export interface IRadii {
    /*
     * The neck bar's radius.
     */
    neck: number;

    /*
     * The head bar's radius.
     */
    head: number;
  }

  /** One admitted neck and head trajectory by its normalized share. */
  export type TurnReader = (share: number) => EquineHeadReach.ITurn;

  /*
   * Plan against the currently displayed bars and obstacles. Each candidate
   * samples its two prepared quaternion curves for the checks and, if admitted,
   * the final pose read.
   */
  export function plan(
    bars: EquineHeadReach.IBars,
    radii: IRadii,
    start: EquineHeadReach.ITurn,
    goal: EquineHeadReach.ITurn,
    obstacles: readonly IObstacle[],
  ): TurnReader {
    const direct: TurnReader = prepareLeg(start, goal);
    if (obstacles.length === 0) return direct;
    const clearance: (turnAt: TurnReader) => IClearance =
      prepareClearance(bars, radii, obstacles.map(prepareObstacle));
    let best: IClearance = clearance(direct);
    if (best.gap >= 0) return direct;
    for (const dip of DIPS) {
      const via: EquineHeadReach.ITurn = EquineHeadReach.pitched(
        bars,
        dip,
        dip / 2,
      );
      const first: TurnReader = prepareLeg(start, via);
      const second: TurnReader = prepareLeg(via, goal);
      const path: TurnReader = (share: number): EquineHeadReach.ITurn =>
        share <= 0.5 ? first(2 * share) : second(2 * share - 1);
      const clear: IClearance = clearance(path);
      if (clear.gap >= 0) return path;
      if (clear.gap > best.gap) best = clear;
    }
    throw new RangeError(
      `No head trajectory clears the other body: the best still passes ${-best.gap} m into its ${best.where}`,
    );
  }

  /*
   * The rest carriage: no turn.
   * Returns: The identity turns.
   */
  export function rest(): EquineHeadReach.ITurn {
    return { neck: IDENTITY, head: IDENTITY };
  }

  /* Prepare the fixed neck and head endpoints for a candidate leg. */
  export function prepareLeg(
    from: EquineHeadReach.ITurn,
    to: EquineHeadReach.ITurn,
  ): (share: number) => EquineHeadReach.ITurn {
    // Godot's Quaternion::slerp selects a hemisphere from the endpoint dot.
    // Each candidate checks the same endpoints at every clearance share.
    const neck: (share: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareSlerp(from.neck, to.neck);
    const head: (share: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareSlerp(from.head, to.head);
    return (share: number): EquineHeadReach.ITurn => ({
      neck: neck(share),
      head: head(share),
    });
  }

  /*
   * A trajectory's least clearance from every obstacle over its checked shares, its
   * end allowed to touch: negative where it passes into one.
   */
  function prepareClearance(
    bars: EquineHeadReach.IBars,
    radii: IRadii,
    obstacles: readonly IPreparedObstacle[],
  ): (turnAt: TurnReader) => IClearance {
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
    return (turnAt: TurnReader): IClearance => {
      let least: IClearance = { gap: Infinity, where: "" };
      for (let k: number = 0; k <= CHECKS; k++) {
        const share: number = k / CHECKS;
        const turn: EquineHeadReach.ITurn = turnAt(share);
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

  /*
   * Bind the current obstacle before checking the neck and head at each share.
   */
  function prepareObstacle(obstacle: IObstacle): IPreparedObstacle {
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

  /*
   * The model's own frame, in which the obstacles are placed.
   */
  const ORIGIN: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
}

/*
 * The neck and head dips a trajectory may pass through, degrees of neck pitch, the
 * head pitching half as far: authored candidates, the direct path first.
 */
const DIPS: readonly number[] = [15, 30, 45, 60, 75];

/*
 * The shares at which a trajectory is checked for clearance, end shares included.
 */
const CHECKS: number = 12;

/*
 * The clearance a trajectory may close to at its end, metres: a touching reach
 * meets its target there.
 */
const TOUCH: number = 1e-3;

/*
 * The unit quaternion.
 */
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/* One current obstacle's signed separation from a moving capsule. */
interface IPreparedObstacle {
  id: string;
  gap(from: IAutoMovieVector3, to: IAutoMovieVector3, radius: number): number;
}

/*
 * A trajectory's least clearance and where it is least.
 */
interface IClearance {
  /*
   * Metres; negative where the trajectory passes into a bar.
   */
  gap: number;

  /*
   * The bar, the moving bar and the share.
   */
  where: string;
}
