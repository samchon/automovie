import type {
  IAutoMovieMotionTrajectory,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAutoMovieEnginePrepared } from "./IAutoMovieEnginePrepared";
import type { IAutoMovieEngineRefusal } from "./IAutoMovieEngineRefusal";
import { motionPathFromPlan } from "./internal/motionPathFromPlan";
import { prepareMotionPath } from "./internal/prepareMotionPath";

/**
 * A curve in space read by arc length, such as a rail, a lane, a flight line
 * or the line a snake follows.
 *
 * Use it when a place is a distance along a curve. Take a distance that changes
 * with time from `AutoMovieEngineMotionTrajectoryPlanner` or
 * `AutoMovieEngineMotionProfile`, and read this path there.
 *
 * Skill and seed change nothing here.
 */
export namespace AutoMovieEngineMotionPath {
  /** The points a path passes through and how it joins them. */
  export interface IProps {
    /** At least two points, metres; consecutive points differ. */
    points: readonly IAutoMovieVector3[];

    /**
     * `smooth` passes through every point with a continuous tangent, and
     * `straight` joins the points by segments; `smooth` when absent.
     */
    join?: "smooth" | "straight";

    /** Whether the last point joins the first; false when absent. */
    closed?: boolean;

    /**
     * The direction the frame's +Y leans toward at the start, any nonzero
     * length; world +Y when absent.
     */
    up?: IAutoMovieVector3;

    /**
     * The turn added about the tangent at each point, degrees, one per point,
     * such as a track's cant; 0 everywhere when absent.
     */
    tilt?: readonly number[];
  }

  /** A path at one distance along it. */
  export interface ISample {
    /** The distance, metres, wrapped into the path when it is closed. */
    distance: number;

    /** The point, metres. */
    point: IAutoMovieVector3;

    /** The unit direction of travel. */
    tangent: IAutoMovieVector3;

    /**
     * The frame: +Z along the tangent, +Y carried without twist from the start
     * and then turned by the tilt.
     */
    rotation: IAutoMovieQuaternion;

    /**
     * The curvature vector, one over metres, square to the tangent and toward
     * the bend's centre.
     */
    curvature: IAutoMovieVector3;
  }

  /** The nearest place on a path to a point. */
  export interface INearest extends ISample {
    /** The distance from the point to the path, metres, not negative. */
    gap: number;
  }

  /** A path prepared once. */
  export interface IPrepared {
    /** The path's length, metres, positive. */
    length: number;

    /** Whether the path closes on itself. */
    closed: boolean;

    /**
     * The path at a distance from its start.
     *
     * @param distance Metres. An open path runs on straight past its ends, and
     *   a closed one wraps.
     * @returns A fresh sample.
     */
    at: (distance: number) => ISample;

    /**
     * The place on the path nearest a point.
     *
     * @param point The point, metres.
     * @returns The nearest place; of several, the one first along the path.
     */
    nearest: (point: IAutoMovieVector3) => INearest;
  }

  /** Why a path is refused. */
  export type RefusalKind = "points" | "coincident" | "tilt" | "up";

  /**
   * Prepares a path through points, measured by arc length.
   *
   * Every distance lies within `AutoMovieEngineFilmTolerance`'s position
   * refinement of the curve's own. A read costs one binary search and one cubic,
   * and `nearest` the roots of one quintic per segment near the point. Between
   * two points the tilt changes linearly.
   *
   * A smooth path is the centripetal Catmull-Rom curve of three.js
   * `CatmullRomCurve3` (r160, `src/extras/curves/CatmullRomCurve3.js`, MIT). Its
   * lengths and frames follow Godot's `Curve3D` baking and
   * `sample_baked_with_rotation` (Godot 7c97c29, `scene/resources/curve.cpp`,
   * MIT). A closed path's frame returns to its start, its leftover twist spread
   * evenly along the length.
   *
   * @param props The points, their join, closing, up direction and tilts.
   * @returns The path, or a refusal: `points` for fewer than two, or fewer than
   *   three when closed (give more); `coincident` for equal consecutive points
   *   (drop one); `tilt` for tilts not one per point (give one each); `up` for
   *   an up along the first tangent (give one across it).
   */
  export function prepare(
    props: IProps,
  ): IAutoMovieEnginePrepared<IPrepared> | IAutoMovieEngineRefusal<RefusalKind> {
    return prepareMotionPath(props);
  }

  /**
   * Reads a planned trajectory's route as a path with the plan's own distances.
   *
   * Use it to lay a chain, a train or a track belt along a route already
   * planned with time. No refusal.
   *
   * Follows the shared curve of Godot's `Path3D` and `PathFollow3D` (Godot
   * 7c97c29, `scene/3d/path_3d.cpp`, MIT).
   *
   * @param plan The planned trajectory.
   * @returns The path under the plan, its frame pitched with the grade.
   */
  export function fromPlan(plan: IAutoMovieMotionTrajectory.IPlan): IPrepared {
    return motionPathFromPlan(plan);
  }
}
