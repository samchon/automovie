import type { IAutoMovieVector3 } from "@automovie/interface";

import { pendingKernel } from "../internal/pendingKernel";
import type { IAutoMovieEngineMotionPlan } from "./IAutoMovieEngineMotionPlan";
import type { IAutoMovieEnginePrepared } from "./IAutoMovieEnginePrepared";
import type { IAutoMovieEngineRefusal } from "./IAutoMovieEngineRefusal";

/**
 * A helicopter's or drone's path, tilt and rotor speeds.
 *
 * Use it for hover, take-off, travel, landing and a descent without power. A
 * hover is two waypoints at one point. For a winged flyer use
 * `AutoMovieEngineMotionFlight`.
 *
 * Skill and seed change nothing here.
 */
export namespace AutoMovieEngineMotionRotorcraft {
  /** A point the craft passes. */
  export interface IWaypoint {
    /** Film seconds, strictly increasing. */
    seconds: number;

    /** The craft's reference point, world metres. */
    position: IAutoMovieVector3;

    /** Degrees about +Y from +Z toward +X; the way it travels when absent. */
    heading?: number;

    /** Its velocity there, metres per second; free when absent. */
    velocity?: IAutoMovieVector3;
  }

  /** One rotor, its thrust along the craft's +Y. */
  export interface IRotor {
    /** Its hub in the craft's frame, metres. */
    position: IAutoMovieVector3;

    /** The way it turns seen from above. */
    spin: "clockwise" | "counterclockwise";

    /** Thrust over speed squared, newton second squared, positive. */
    thrust: number;

    /** Drag moment over speed squared, newton metre second squared. */
    moment: number;

    /** The greatest speed, radians per second, positive. */
    speed: number;
  }

  /** A craft and the path it flies. */
  export interface IProps {
    /** The waypoints, at least two; the craft rests at the first and last. */
    waypoints: readonly IWaypoint[];

    /** The mass, kilograms, positive. */
    mass: number;

    /** Principal moments of inertia, kilogram square metres, positive. */
    inertia: IAutoMovieVector3;

    /** The rotors, at least one. */
    rotors: readonly IRotor[];

    /** The greatest tilt, degrees, above 0 and under 90. */
    tilt: number;
  }

  /** A planned flight. */
  export interface IPlan extends IAutoMovieEngineMotionPlan {
    /** Each rotor's speed at a film second, radians per second. */
    rotors: (seconds: number) => number[];

    /** Each rotor's turn since `from`, degrees, for its drawn blades. */
    turns: (seconds: number) => number[];

    /** The greatest tilt reached, degrees. */
    tilt: number;
  }

  /** A descent without power. */
  export interface IAutorotation {
    /** Where the engine fails, world metres. */
    position: IAutoMovieVector3;

    /** The velocity there, metres per second. */
    velocity: IAutoMovieVector3;

    /** The film second the engine fails. */
    seconds: number;

    /** The ground's height, world metres. */
    ground: number;

    /** The mass, kilograms, positive. */
    mass: number;

    /** The rotor's radius, metres, positive. */
    radius: number;

    /** The rotor's moment of inertia about its mast, kilogram square metres. */
    inertia: number;

    /** The rotor's normal speed, radians per second, positive. */
    speed: number;

    /** The glide's forward speed, metres per second, positive. */
    glide: number;

    /** The height the flare begins at, metres, positive. */
    flare: number;

    /** The greatest sink at touchdown, metres per second, positive. */
    sink: number;
  }

  /** Why a flight is refused. */
  export type RefusalKind =
    | "waypoints"
    | "tilt"
    | "thrust"
    | "rotors"
    | "height"
    | "sink";

  /**
   * Plans the smoothest flight through waypoints, with the tilt and rotor
   * speeds its acceleration needs.
   *
   * It claims the craft's frame, each rotor's speed and turn, and an instant
   * `waypoint<k>` at each point. The path is
   * `AutoMovieEngineMotionMinimumSnap.prepare` and the tilt
   * `AutoMovieEngineMotionAttitude.coordinated`.
   *
   * Follows Mellinger and Kumar 2011, "Minimum snap trajectory generation and
   * control for quadrotors". The rotor model is drake a09e193,
   * `examples/quadrotor/quadrotor_plant.cc`, BSD-3.
   *
   * @param props The craft and its waypoints.
   * @returns The flight, or a refusal: `waypoints` (axis `waypoints`) too few
   *   or out of order: fix them; `tilt` or `thrust` (axis
   *   `waypoints[i].seconds`) past its limit: give the leg more time; `rotors`
   *   (axis `rotors`) that cannot turn the craft: add one.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function prepare(
    props: IProps,
  ): IAutoMovieEnginePrepared<IPlan> | IAutoMovieEngineRefusal<RefusalKind> {
    return pendingKernel("AutoMovieEngineMotionRotorcraft.prepare", [props]);
  }

  /**
   * Plans a glide, flare and touchdown after the engine fails.
   *
   * It claims the craft's frame, the rotor's speed and turn, and instants
   * `entry`, `flare`, `cushion` and `touchdown`.
   *
   * Follows the FAA Helicopter Flying Handbook, FAA-H-8083-21B, chapter 11,
   * autorotation.
   *
   * @param props The craft at the failure and its landing.
   * @returns The descent, or a refusal: `height` (axis `position.y`) too low to
   *   flare: start higher; `sink` (axis `sink`) past its limit: raise `flare`
   *   or the rotor's inertia.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function autorotate(
    props: IAutorotation,
  ): IAutoMovieEnginePrepared<IPlan> | IAutoMovieEngineRefusal<RefusalKind> {
    return pendingKernel("AutoMovieEngineMotionRotorcraft.autorotate", [props]);
  }
}
