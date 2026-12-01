import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionTrajectory,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { pendingKernel } from "../internal/pendingKernel";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import type { IAutoMovieEngineMotionPlan } from "./IAutoMovieEngineMotionPlan";
import type { IAutoMovieEnginePrepared } from "./IAutoMovieEnginePrepared";
import type { IAutoMovieEngineRefusal } from "./IAutoMovieEngineRefusal";
import { orbitAnomaly } from "./internal/orbitAnomaly";
import { orbitConic } from "./internal/orbitConic";
import { refuseKernel } from "./internal/refuseKernel";

/**
 * A spacecraft's path: orbit, launch, powered landing and docking.
 *
 * Positions are metres from the central body for an orbit, and world metres for
 * a launch or a landing. For a turn of the craft in place use
 * `AutoMovieEngineMotionAttitude.prepareSlew`.
 *
 * Skill and seed change nothing here.
 */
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
    mass: (t: number) => number;

    /** The thrust at a film second, newtons. */
    thrust: (t: number) => number;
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
    thrust: (t: number) => IAutoMovieVector3;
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
   * Prepares an orbit in closed form through Kepler's equation.
   *
   * The mean anomaly grows at `n = sqrt(mu / |a|^3)` from the epoch's; an
   * ellipse's eccentric anomaly follows by Markley's non-iterative solver and
   * a hyperbola's by Newton's method on `e sinh F − F`. It claims the craft's
   * point, +Z along its velocity and +Y along its angular momentum, and
   * instants `periapsis1` and `apoapsis1`, the first of each from the epoch;
   * a hyperbola has no apoapsis, and a periapsis only while it approaches.
   * Reads before the epoch hold the epoch's point at rest.
   *
   * Follows poliastro 21fd771, MIT: `src/poliastro/core/elements.py`
   * (`coe2rv`), `src/poliastro/core/angles.py` and
   * `src/poliastro/core/propagation/markley.py`, after Markley 1995,
   * "Kepler equation solver", Celest. Mech. Dyn. Astr. 63:101.
   *
   * @param orbit The elements, epoch and central body.
   * @returns The orbit, or a refusal: `eccentricity` (axis
   *   `elements.eccentricity`) negative or 1: use one in `feasible`, or a
   *   hyperbola's `anomaly` (axis `elements.anomaly`) on or past its
   *   asymptotes: use one in `feasible`; `semiMajor` (axis
   *   `elements.semiMajor`) of the wrong sign: positive below an eccentricity
   *   of 1, negative above.
   */
  export function prepare(
    orbit: IOrbit,
  ): IAutoMovieEnginePrepared<IOrbitPlan> | IAutoMovieEngineRefusal<RefusalKind> {
    const shape: IElements = orbit.elements;
    const mu: number = orbit.mu;
    const epoch: number = orbit.epoch;
    const ecc: number = shape.eccentricity;
    if (!(ecc >= 0) || ecc === 1)
      return refuseKernel(
        "eccentricity",
        "elements.eccentricity",
        ecc,
        "use an eccentricity from 0 other than 1",
        { minimum: 0, unit: "" },
      );
    const a: number = shape.semiMajor;
    if (ecc < 1 ? !(a > 0) : !(a < 0))
      return refuseKernel(
        "semiMajor",
        "elements.semiMajor",
        a,
        ecc < 1
          ? "give an ellipse a positive semi-major axis"
          : "give a hyperbola a negative semi-major axis",
        ecc < 1 ? { minimum: 0, unit: "m" } : { maximum: 0, unit: "m" },
      );
    const nu0: number = shape.anomaly * DEGREE;
    const asymptote: number = ecc > 1 ? Math.acos(-1 / ecc) : Math.PI;
    if (ecc > 1 && !(Math.abs(nu0) < asymptote))
      return refuseKernel(
        "eccentricity",
        "elements.anomaly",
        shape.anomaly,
        "give a true anomaly strictly within the hyperbola's asymptotes",
        {
          minimum: -asymptote / DEGREE,
          maximum: asymptote / DEGREE,
          unit: "°",
        },
      );
    const p: number = a * (1 - ecc) * (1 + ecc);
    const axes: orbitConic.IPerifocal = orbitConic.perifocal(
      shape.inclination * DEGREE,
      shape.node * DEGREE,
      shape.periapsis * DEGREE,
    );
    const motion: number = Math.sqrt(mu / Math.abs(a) ** 3);
    const mean0: number = orbitAnomaly.prepareMean(ecc)(nu0);
    const period: number = ecc < 1 ? (2 * Math.PI) / motion : Infinity;
    const instants: IAutoMovieMotionTrajectory.IPlanInstant[] = [];
    if (ecc < 1) {
      instants.push(
        {
          seconds:
            epoch +
              AutoMovieEngineMath.positiveModulo(-mean0, 2 * Math.PI) /
                motion,
          label: "periapsis1",
        },
        {
          seconds:
            epoch +
              AutoMovieEngineMath.positiveModulo(Math.PI - mean0, 2 * Math.PI) /
                motion,
          label: "apoapsis1",
        },
      );
      instants.sort(
        (
          x: IAutoMovieMotionTrajectory.IPlanInstant,
          y: IAutoMovieMotionTrajectory.IPlanInstant,
        ): number => x.seconds - y.seconds,
      );
    } else if (mean0 <= 0)
      instants.push({ seconds: epoch - mean0 / motion, label: "periapsis1" });
    const trueAnomaly: (mean: number) => number =
      orbitAnomaly.prepareTrueAnomaly(ecc);
    const stateAt: (nu: number) => orbitConic.IState = orbitConic.prepareState(
      mu,
      p,
      ecc,
      axes,
    );
    const turning: number = mu * Math.sqrt(mu * p);
    function at(t: number): IAutoMovieMotionFrameSample {
      const state: orbitConic.IState = stateAt(
        trueAnomaly(mean0 + motion * (Math.max(t, epoch) - epoch)),
      );
      const distance: number = AutoMovieEngineVector3.length(state.position);
      const speed: number = AutoMovieEngineVector3.length(state.velocity);
      const ahead: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
        state.velocity,
        1 / speed,
      );
      const rotation: IAutoMovieQuaternion =
        AutoMovieEngineMath.quaternionFromBasis(
          AutoMovieEngineVector3.cross(axes.normal, ahead),
          axes.normal,
          ahead,
        );
      if (t < epoch)
        return {
          transform: { position: state.position, rotation },
          velocity: { x: 0, y: 0, z: 0 },
          angularVelocity: { x: 0, y: 0, z: 0 },
          acceleration: { x: 0, y: 0, z: 0 },
        };
      // The velocity turns about the orbit's normal at |v × a| / |v|², and
      // v × a = mu h / r³ with |h| = sqrt(mu p).
      return {
        transform: { position: state.position, rotation },
        velocity: state.velocity,
        angularVelocity: AutoMovieEngineVector3.scale(
          axes.normal,
          turning / (distance ** 3 * speed ** 2),
        ),
        acceleration: AutoMovieEngineVector3.scale(
          state.position,
          -mu / distance ** 3,
        ),
      };
    }
    return {
      success: true,
      value: {
        from: epoch,
        to: Infinity,
        instants,
        at,
        period,
        periapsis: p / (1 + ecc),
        apoapsis: ecc < 1 ? p / (1 - ecc) : Infinity,
      },
    };
  }

  /**
   * Prepares the orbit a position and velocity give.
   *
   * Use it after a burn: take the state from the first orbit, add the burn, and
   * prepare the orbit this returns. A circular orbit (eccentricity under 1e-8)
   * puts its periapsis at the node and an equatorial one (inclination under
   * 1e-8 radians) its node on +Z, so the anomaly then counts from there.
   *
   * Follows poliastro 21fd771, `src/poliastro/core/elements.py`, `rv2coe`, MIT.
   *
   * @param mu The gravitational parameter, cubic metres per second squared.
   * @returns The reader of a position and velocity: the elements, or a refusal:
   *   `parabolic` (axis `velocity`) for an eccentricity within 1e-8 of 1, an
   *   exact escape: change the speed.
   */
  export function prepareElements(
    mu: number,
  ): (
    state: IState,
  ) =>
    | IAutoMovieEnginePrepared<IElements>
    | IAutoMovieEngineRefusal<RefusalKind> {
    const read: (
      position: IAutoMovieVector3,
      velocity: IAutoMovieVector3,
    ) => orbitConic.IElements = orbitConic.prepareElements(mu);
    return (
      state: IState,
    ):
      | IAutoMovieEnginePrepared<IElements>
      | IAutoMovieEngineRefusal<RefusalKind> => {
      const coe: orbitConic.IElements = read(state.position, state.velocity);
      if (Math.abs(coe.ecc - 1) < 1e-8)
        return refuseKernel(
          "parabolic",
          "velocity",
          coe.ecc,
          "change the speed so the orbit is an ellipse or a hyperbola",
        );
      return {
        success: true,
        value: {
          semiMajor: coe.p / ((1 - coe.ecc) * (1 + coe.ecc)),
          eccentricity: coe.ecc,
          inclination: coe.inc / DEGREE,
          node: coe.raan / DEGREE,
          periapsis: coe.argp / DEGREE,
          anomaly: coe.nu / DEGREE,
        },
      };
    };
  }

  /**
   * Plans a launch through its stages with a gravity turn.
   *
   * It claims the rocket's frame, nose +Y along its thrust, and instants
   * `ignition`, `pitch`, `burnout<k>` and `separation<k>`. Air drag is not
   * modelled.
   *
   * Follows Tsiolkovsky's rocket equation and Culler and Fried 1957, "Universal
   * gravity turn trajectories". No open source under a usable licence was
   * found: JSBSim c5858b8 is LGPL.
   *
   * @param props The pad, stages, payload and pitch-over.
   * @returns The ascent, or a refusal: `thrust` (axis `stages[i].thrust`) under
   *   the weight: raise it into `feasible`; `ground` (axis `pitch`) for a path
   *   that meets the ground: pitch later or less.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function ascend(
    props: IAscent,
  ): IAutoMovieEnginePrepared<IAscentPlan> | IAutoMovieEngineRefusal<RefusalKind> {
    return pendingKernel("AutoMovieEngineMotionOrbit.ascend", [props]);
  }

  /**
   * Plans a powered landing onto a pad.
   *
   * The thrust acceleration is quadratic in time, so position and velocity meet
   * the pad at `touchdown`. It claims the craft's frame, +Y along its thrust,
   * and instants `ignition` and `touchdown`.
   *
   * Follows Klumpp 1974, "Apollo lunar descent guidance", Automatica 10:133.
   *
   * @param props The burn, the pad and the limits.
   * @returns The landing, or a refusal: `thrust` or `tilt` (axis `touchdown`)
   *   past its limits: use a second in `feasible`; `ground` (axis `from`) for a
   *   path under the pad: start higher; `seconds` (axis `touchdown`) not after
   *   `start`: move it later.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function land(
    props: ILanding,
  ): IAutoMovieEnginePrepared<ILandingPlan> | IAutoMovieEngineRefusal<RefusalKind> {
    return pendingKernel("AutoMovieEngineMotionOrbit.land", [props]);
  }

  /**
   * Plans an approach to a docking port and a straight run along its axis.
   *
   * It claims the chaser's frame in the target's frame, and instants `corridor`
   * and `contact`. Carry it on the target's orbit to place it in the world.
   *
   * Follows Clohessy and Wiltshire 1960, "Terminal guidance system for
   * satellite rendezvous", J. Aerospace Sci. 27:653.
   *
   * @param props The chaser, the port, the corridor and the seconds.
   * @returns The approach, or a refusal: `corridor` (axis `corridor`) not
   *   before the port: lengthen it; `seconds` (axis `corridorSecond` or `end`)
   *   that do not increase: move it later.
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

/*
 * Radians per degree.
 */
const DEGREE: number = Math.PI / 180;
