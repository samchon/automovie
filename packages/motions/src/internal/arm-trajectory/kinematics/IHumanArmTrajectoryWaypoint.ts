import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISite as IHumanArmTrajectoryModelSite } from "../human-arm-trajectory-model/ISite";

/**
 * What a context holds at one waypoint for every arm, built once with the
 * context: its frames and sites, the arm resting there placed and its
 * colliders, each site's touched collider and normal, and the shapes the arm
 * can reach. The pair allowances read there are the context's own tables
 * (`HumanArmTrajectoryAllowances`).
 */
export interface IHumanArmTrajectoryWaypoint {
  /**
   * Each arm's frame.
   */
  frames: IAutoMovieMotionHumanArmGeometry.IFrame[];
  /**
   * Each arm's site, on the hold.
   */
  sites: (IHumanArmTrajectoryModelSite | undefined)[];
  /**
   * Each arm resting at the waypoint, placed: the rest arm, or at a fixed
   * last waypoint the arm the action leaves to, which the waypoint holds.
   */
  placed: IAutoMovieMotionHumanArmGeometry.IPlaced[];
  /**
   * Each arm's colliders resting there, which the other arm's probes are read
   * against.
   */
  colliders: IAutoMovieMotionHumanArmGeometry.IShape[][];
  /**
   * Each arm's site's touched collider; -1 where none.
   */
  touched: number[];
  /**
   * Signed height of a fixed site over that collider, metres.
   */
  heights: (number | undefined)[];
  /**
   * Each arm's site's outward normal.
   */
  normals: (IAutoMovieVector3 | undefined)[];
  /**
   * Each arm's frame's shapes any placement of the arm can come within the
   * pairs' reach of, ascending (`HumanArmShapes.prepareReachable`).
   */
  reachable: number[][];
}
