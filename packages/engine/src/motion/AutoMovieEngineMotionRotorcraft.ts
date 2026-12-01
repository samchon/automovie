import type { IAutoMovieVector3 } from "@automovie/interface";

import { pendingKernel } from "../internal/pendingKernel";
import type { IAutoMovieEngineMotionPlan } from "./IAutoMovieEngineMotionPlan";
import type { IAutoMovieEnginePrepared } from "./IAutoMovieEnginePrepared";
import type { IAutoMovieEngineRefusal } from "./IAutoMovieEngineRefusal";

/** A helicopter's or drone's path, attitude and rotor speeds. */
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
   * Plans a minimum-snap flight through waypoints with its attitude and rotor
   * speeds (Mellinger and Kumar 2011; drake a09e193,
   * `examples/quadrotor/quadrotor_plant.cc`, BSD-3).
   *
   * @param props The craft and its waypoints.
   * @returns The flight, or a refusal: `waypoints` for too few or unordered;
   *   `tilt` past its limit; `thrust` past a rotor's; `rotors` that cannot
   *   turn the craft.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function prepare(
    props: IProps,
  ): IAutoMovieEnginePrepared<IPlan> | IAutoMovieEngineRefusal<RefusalKind> {
    return pendingKernel("AutoMovieEngineMotionRotorcraft.prepare", [props]);
  }

  /**
   * Plans a glide, flare and touchdown without power (FAA Helicopter Flying
   * Handbook FAA-H-8083-21B, chapter 11, autorotation).
   *
   * @param props The craft at the failure and its landing.
   * @returns The descent, or a refusal: `height` too low to flare; `sink` past
   *   its limit.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function autorotate(
    props: IAutorotation,
  ): IAutoMovieEnginePrepared<IPlan> | IAutoMovieEngineRefusal<RefusalKind> {
    return pendingKernel("AutoMovieEngineMotionRotorcraft.autorotate", [props]);
  }
}
