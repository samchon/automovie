import type {
  IAutoMovieMotionGround,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { pendingKernel } from "../internal/pendingKernel";
import type { IAutoMovieEnginePrepared } from "./IAutoMovieEnginePrepared";
import type { IAutoMovieEngineRefusal } from "./IAutoMovieEngineRefusal";

/**
 * Where one foot stands on a slope, a curb, a stone or ice, and how it slides
 * where it does not hold.
 *
 * Use it for a step placed by itself. For a whole gait give `foothold` to
 * `AutoMovieEngineMotionStride.preparePlan`, and for the body over several feet use
 * `AutoMovieEngineMotionGroundFit.prepareFit`.
 *
 * Skill and seed change nothing here.
 */
export namespace AutoMovieEngineMotionFoothold {
  /** A sole looking for a place. */
  export interface IProps {
    /** The wanted place, world metres; only `x` and `z` are read. */
    near: IAutoMovieVector3;

    /** Degrees about +Y from +Z toward +X the sole points. */
    heading: number;

    /** The sole's points in its frame, metres, +Y up, at least three. */
    sole: readonly IAutoMovieVector3[];

    /** The ground. */
    ground: IAutoMovieMotionGround;

    /** How far the place may move, metres, not negative; 0 keeps it. */
    radius: number;

    /** The steepest slope it stands on, degrees; 45 when absent. */
    slope?: number;

    /** The greatest gap under a sole point, metres; the film's when absent. */
    gap?: number;

    /** The sole's friction, dimensionless; the ground's when absent. */
    friction?: number;

    /** Places already taken, world metres, kept a sole's length away. */
    taken?: readonly IAutoMovieVector3[];
  }

  /** A foothold. */
  export interface IFoothold {
    /** The sole's origin, world metres. */
    position: IAutoMovieVector3;

    /** The sole's attitude, +Y along the ground's normal. */
    rotation: IAutoMovieQuaternion;

    /** The ground's normal, unit. */
    normal: IAutoMovieVector3;

    /** The slope, degrees. */
    slope: number;

    /** Each sole point's gap to the ground, metres, negative inside. */
    gaps: number[];

    /** Metres moved from the wanted place. */
    moved: number;

    /** The friction the slope asks, dimensionless. */
    demand: number;

    /** Whether the demand passes the friction, so the foot slips. */
    slips: boolean;
  }

  /** A foot's slide down a slope it cannot hold. */
  export interface ISlide {
    /** The foothold that slips. */
    foothold: IFoothold;

    /** The sliding friction, dimensionless, not negative. */
    friction: number;

    /** The film second the foot starts to slip. */
    start: number;

    /** Its velocity then, metres per second, along the ground. */
    velocity: IAutoMovieVector3;

    /** Seconds until it is lifted or caught, positive. */
    duration: number;
  }

  /** Why a foothold is refused. */
  export type RefusalKind = "sole" | "slope" | "gap" | "taken";

  /**
   * Finds the place nearest a wanted point where a sole fits the ground.
   *
   * The sole lies along the ground's normal. `slips` says whether the ground's
   * friction, or the given one, holds it.
   *
   * Follows towr d6c6787, `towr/include/towr/terrain/height_map.h`, BSD-3, for
   * the terrain, and ozz-animation 744eb9d, `samples/foot_ik/`, MIT, for the
   * sole.
   *
   * @param props The sole, the wanted place and the ground.
   * @returns The foothold, or a refusal naming what no place within `radius`
   *   meets, with axis `near`: `sole`, `slope`, `gap` or `taken`. Widen
   *   `radius`, or move `near` onto better ground.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function find(
    props: IProps,
  ): IAutoMovieEnginePrepared<IFoothold> | IAutoMovieEngineRefusal<RefusalKind> {
    return pendingKernel("AutoMovieEngineMotionFoothold.find", [props]);
  }

  /**
   * Slides a foot that does not hold, until it is lifted.
   *
   * Give it the slipping foothold `find` returned. A foothold that holds stays
   * still. No refusal.
   *
   * Follows Coulomb sliding as `AutoMovieEnginePhysicalProp.slide` reads it, on
   * the plane of towr d6c6787, `height_map.h`, BSD-3.
   *
   * @param props The foothold and the slip.
   * @returns The foot's position by film second, world metres.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function prepareSlide(
    props: ISlide,
  ): (t: number) => IAutoMovieVector3 {
    return pendingKernel("AutoMovieEngineMotionFoothold.slide", [props]);
  }
}
