import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { pendingKernel } from "../internal/pendingKernel";
import type { IAutoMovieEngineMotionPlan } from "./IAutoMovieEngineMotionPlan";
import type { IAutoMovieEnginePrepared } from "./IAutoMovieEnginePrepared";
import type { IAutoMovieEngineRefusal } from "./IAutoMovieEngineRefusal";

/** Spacecraft motion: orbits, ascent, landing and docking. */
export namespace AutoMovieEngineMotionOrbit {
  /** Classical elements about a central body at the world origin. */
  export interface IElements {
    /** The semi-major axis, metres; negative for a hyperbola. */
    semiMajor: number;

    /** The eccentricity, 0 or more and not 1. */
    eccentricity: number;

    /** The inclination to the XZ plane, degrees, 0 to 180. */
    inclination: number;

    /** The ascending node about +Y from +Z toward +X, degrees. */
    node: number;

    /** The periapsis from the node, degrees. */
    periapsis: number;

    /** The true anomaly at the epoch, degrees. */
    anomaly: number;
  }

  /** An orbit to prepare. */
  export interface IOrbit {
    /** The elements. */
    elements: IElements;

    /** The film second the elements hold at. */
    epoch: number;

    /** The central body's gravitational parameter, cubic metres per second squared. */
    mu: number;
  }

  /** A state to find the orbit of. */
  export interface IState {
    /** World metres from the central body. */
    position: IAutoMovieVector3;

    /** Metres per second. */
    velocity: IAutoMovieVector3;
  }

  /** A prepared orbit. */
  export interface IOrbitPlan extends IAutoMovieEngineMotionPlan {
    /** Seconds a revolution takes; `Infinity` for a hyperbola. */
    period: number;

    /** The nearest distance, metres. */
    periapsis: number;

    /** The farthest distance, metres; `Infinity` for a hyperbola. */
    apoapsis: number;
  }

  /** One powered stage. */
  export interface IStage {
    /** Its dry mass, kilograms, positive. */
    dry: number;

    /** Its propellant, kilograms, positive. */
    propellant: number;

    /** Its thrust, newtons, positive. */
    thrust: number;

    /** Its specific impulse, seconds, positive. */
    impulse: number;
  }

  /** A launch over flat ground. */
  export interface IAscent {
    /** The pad, world metres. */
    pad: IAutoMovieVector3;

    /** The ignition's film second. */
    start: number;

    /** The stages, first to last, at least one. */
    stages: readonly IStage[];

    /** The payload, kilograms, not negative. */
    payload: number;

    /** Seconds of coast between stages; 0 when absent. */
    coast?: number;

    /** Degrees about +Y from +Z toward +X the rocket pitches over toward. */
    heading: number;

    /** Seconds after ignition the pitch-over begins. */
    pitchSecond: number;

    /** The pitch-over's kick from vertical, degrees, above 0 and under 90. */
    pitch: number;
  }

  /** A planned ascent. */
  export interface IAscentPlan extends IAutoMovieEngineMotionPlan {
    /** Each stage's burnout film second. */
    burnouts: readonly number[];

    /** Each stage's separation film second. */
    separations: readonly number[];

    /** The mass at a film second, kilograms. */
    mass: (seconds: number) => number;

    /** The thrust at a film second, newtons. */
    thrust: (seconds: number) => number;
  }

  /** A powered landing. */
  export interface ILanding {
    /** The craft at the burn's start, world metres and metres per second. */
    from: IState;

    /** The burn's film second. */
    start: number;

    /** The touchdown point, world metres. */
    pad: IAutoMovieVector3;

    /** The touchdown's film second, after `start`. */
    touchdown: number;

    /** The descent speed at touchdown, metres per second, not negative. */
    sink: number;

    /** The least thrust acceleration, metres per second squared. */
    minimum: number;

    /** The greatest thrust acceleration, metres per second squared. */
    maximum: number;

    /** The greatest tilt from vertical, degrees, above 0 and under 90. */
    tilt: number;

    /** Gravity, metres per second squared, positive. */
    gravity: number;
  }

  /** A planned landing. */
  export interface ILandingPlan extends IAutoMovieEngineMotionPlan {
    /** The thrust acceleration at a film second, metres per second squared. */
    thrust: (seconds: number) => IAutoMovieVector3;
  }

  /** A docking approach in the target's local frame. */
  export interface IDocking {
    /** The target's orbital speed about its body, radians per second. */
    rate: number;

    /** The chaser at the start in the target's frame: +Y up, +Z ahead. */
    from: IState;

    /** The docking port in the target's frame, metres. */
    port: IAutoMovieVector3;

    /** The port's outward direction in the target's frame, unit. */
    axis: IAutoMovieVector3;

    /** Metres from the port the straight approach begins, positive. */
    corridor: number;

    /** The closing speed at contact, metres per second, positive. */
    contact: number;

    /** The film second it starts. */
    start: number;

    /** The film second it reaches the corridor. */
    corridorSecond: number;

    /** The film second of contact. */
    end: number;

    /** The chaser's attitude at the start; docked attitude when absent. */
    attitude?: IAutoMovieQuaternion;
  }

  /** Why a motion is refused. */
  export type RefusalKind =
    | "eccentricity"
    | "semiMajor"
    | "parabolic"
    | "thrust"
    | "tilt"
    | "ground"
    | "seconds"
    | "corridor";

  /**
   * Prepares an orbit in closed form through Kepler's equation (poliastro
   * 21fd771, `core/propagation/`, MIT).
   *
   * @param orbit The elements, epoch and central body.
   * @returns The orbit, or a refusal: `eccentricity` of 1 or negative;
   *   `semiMajor` whose sign does not fit it.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function prepare(
    orbit: IOrbit,
  ): IAutoMovieEnginePrepared<IOrbitPlan> | IAutoMovieEngineRefusal<RefusalKind> {
    return pendingKernel("AutoMovieEngineMotionOrbit.prepare", [orbit]);
  }

  /**
   * Reads the elements of an orbit from a state (poliastro 21fd771,
   * `core/elements.py`, `rv2coe`, MIT).
   *
   * @param state The position and velocity.
   * @param mu The gravitational parameter, cubic metres per second squared.
   * @returns The elements, or a refusal: `parabolic` for an escape exactly.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function elements(
    state: IState,
    mu: number,
  ): IAutoMovieEnginePrepared<IElements> | IAutoMovieEngineRefusal<RefusalKind> {
    return pendingKernel("AutoMovieEngineMotionOrbit.elements", [state, mu]);
  }

  /**
   * Plans a staged ascent with a gravity turn (Tsiolkovsky's equation; Culler
   * and Fried 1957, "Universal gravity turn trajectories"). No permissive
   * source was found: JSBSim c5858b8 is LGPL.
   *
   * @param props The pad, stages, payload and pitch-over.
   * @returns The ascent, or a refusal: `thrust` under the weight; `ground` for
   *   a path that meets it.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function ascend(
    props: IAscent,
  ): IAutoMovieEnginePrepared<IAscentPlan> | IAutoMovieEngineRefusal<RefusalKind> {
    return pendingKernel("AutoMovieEngineMotionOrbit.ascend", [props]);
  }

  /**
   * Plans a powered landing by Apollo's quadratic guidance (Klumpp 1974,
   * "Apollo lunar descent guidance", Automatica 10:133).
   *
   * @param props The burn, the pad and the limits.
   * @returns The landing, or a refusal: `thrust` or `tilt` past its limits;
   *   `ground` for a path under the pad; `seconds` that do not increase.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function land(
    props: ILanding,
  ): IAutoMovieEnginePrepared<ILandingPlan> | IAutoMovieEngineRefusal<RefusalKind> {
    return pendingKernel("AutoMovieEngineMotionOrbit.land", [props]);
  }

  /**
   * Plans a docking approach by the Clohessy-Wiltshire closed form (Clohessy
   * and Wiltshire 1960, J. Aerospace Sci. 27:653).
   *
   * @param props The chaser, the port, the corridor and the seconds.
   * @returns The approach in the target's frame, or a refusal: `corridor` not
   *   before the port; `seconds` that do not increase.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function dock(
    props: IDocking,
  ):
    | IAutoMovieEnginePrepared<IAutoMovieEngineMotionPlan>
    | IAutoMovieEngineRefusal<RefusalKind> {
    return pendingKernel("AutoMovieEngineMotionOrbit.dock", [props]);
  }
}
