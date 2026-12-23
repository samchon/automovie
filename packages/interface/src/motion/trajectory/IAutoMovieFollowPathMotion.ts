import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMotion } from "../schedule/IAutoMovieMotion";
import type { AutoMoviePathGround } from "./AutoMoviePathGround";

/**
 * Data and callback contracts shared by the FollowPathMotion operations.
 *
 * @todo Waits for the engine to play a periodic schedule of contacts for any
 *   number of ends. Then that schedule replaces this gait.
 */
export namespace IAutoMovieFollowPathMotion {
  /**
   * Bake an admitted in-place gait along an authored world XZ polyline,
   * ignoring waypoint Y and sampling height from optional ground. Whole cycles
   * nearest requested speed determine exact-arrival duration; yaw follows the
   * tangent with a shortest-arc corner blend, and gait root bob/sway rotates
   * with heading. Pathfinding is outside this operation: plan waypoints that
   * keep a walker clear through a built environment with
   * `AutoMovieCoreBuiltRoute.plan`.
   */
  export type IProps = {
    /** Output clip id. */
    id: string;

    /** The looping in-place gait cycle to carry along the path. */
    gait: IAutoMovieMotion;

    /**
     * World-space waypoints, at least two; `y` is ignored (see `ground`).
     *
     * @minItems 2
     */
    waypoints: readonly IAutoMovieVector3[];

    /** Requested pace along the path, m/s. The engine snaps to whole cycles. */
    speed: number;

    /** Ground height: plane scalar or `(x, z) → y` callback. Defaults to `0`. */
    ground?: AutoMoviePathGround;

    /** Corner blend span, meters of arc on both sides combined. Default `0.5`. */
    turnWindow?: number;
  };
}
