import type {
  IAutoMovieMotionGround,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { pendingKernel } from "../internal/pendingKernel";
import type { IAutoMovieEnginePrepared } from "./IAutoMovieEnginePrepared";
import type { IAutoMovieEngineRefusal } from "./IAutoMovieEngineRefusal";

/** Where a sole stands on slopes, curbs, stones and slippery ground. */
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
   * Finds the nearest place a sole fits (towr d6c6787,
   * `towr/include/towr/terrain/height_map.h`, BSD-3; ozz-animation 744eb9d,
   * `samples/foot_ik/`, MIT).
   *
   * @param props The sole, the wanted place and the ground.
   * @returns The foothold, or a refusal naming what no place within the radius
   *   meets: `sole` points, `slope`, `gap` or `taken` places.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function find(
    props: IProps,
  ): IAutoMovieEnginePrepared<IFoothold> | IAutoMovieEngineRefusal<RefusalKind> {
    return pendingKernel("AutoMovieEngineMotionFoothold.find", [props]);
  }

  /**
   * Slides a foot that does not hold, by `AutoMovieEnginePhysicalProp.slide`
   * (towr d6c6787, `towr/include/towr/terrain/height_map.h`, BSD-3).
   *
   * @param props The foothold and the slip.
   * @returns The foot's position by film second, world metres.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function slide(
    props: ISlide,
  ): (seconds: number) => IAutoMovieVector3 {
    return pendingKernel("AutoMovieEngineMotionFoothold.slide", [props]);
  }
}
