import type { ISeparationCore } from "../shape-separation/ISeparationCore";
import type { IRoutePose } from "./IRoutePose";
import type { IRouteStand } from "./IRouteStand";

/** A body that goes, prepared for one scene. */
export interface IRouteBody {
  readonly cores: readonly ISeparationCore[];
  /** Farthest point of the body from its upright axis, metres. */
  readonly girth: number;
  /** Farthest point of the body from its origin, metres. */
  readonly reach: number;
  /** Whether a turn on the spot changes nothing of it. */
  readonly round: boolean;

  /** Place it on the ground nearest to a height. */
  settle(pose: IRoutePose, near: number): IRouteStand;

  /**
   * Carry it on from a stand to a pose close by.
   *
   * @param turn Radians for each metre of the origin's way, or null for a turn on
   *   the spot.
   * @param course Radians from the heading to the way it goes.
   */
  carry(
    from: IRouteStand,
    pose: IRoutePose,
    course: number,
    turn: number | null,
  ): IRouteStand;
}
