import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieMotionTrajectory,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { finiteBinary64Grid } from "../internal/binary64/finiteBinary64Grid";
import type { IAutoMovieEngineMotionPlan } from "./IAutoMovieEngineMotionPlan";
import type { IAutoMovieEngineRefusal } from "./IAutoMovieEngineRefusal";
import { orbitAnomaly } from "./internal/orbitAnomaly";
import { orbitConic } from "./internal/orbitConic";
import { prepareOrbitAscent } from "./internal/prepareOrbitAscent";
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

    /** Seconds from a nonfinal burnout to separation and next ignition; 0 when absent. */
    coast?: number;

    /** Degrees about +Y from +Z toward +X the rocket pitches over toward. */
    heading: number;

    /** Seconds after ignition the pitch-over begins. */
    pitchTime: number;

    /** The pitch-over's kick from vertical, degrees, above 0 and under 90. */
    pitch: number;
  }

  /** A planned ascent. */
  export interface IAscentPlan extends IAutoMovieEngineMotionPlan {
    /** Each stage's burnout film second. */
    burnouts: readonly number[];

    /** Each stage's separation film second. The final stage separates at cutoff. */
    separations: readonly number[];

    /** Attached mass in kilograms, with the dropped mass removed at separation. */
    mass: (t: number) => number;

    /** Thrust in newtons on each burn's start-inclusive, end-exclusive interval. */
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
    /** The circular target orbit's angular rate, radians per second. */
    rate: number;

    /** The chaser before departure in the target's frame. +Y is radial and +Z is prograde. */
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
    corridorTime: number;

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
    | "mass"
    | "thrust"
    | "tilt"
    | "ground"
    | "precision"
    | "time"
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
  ):
    | IAutoMovieMotionPreparationSuccess<IOrbitPlan>
    | IAutoMovieEngineRefusal<RefusalKind> {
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
          time:
            epoch +
            AutoMovieEngineMath.positiveModulo(-mean0, 2 * Math.PI) / motion,
          label: "periapsis1",
        },
        {
          time:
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
        ): number => x.time - y.time,
      );
    } else if (mean0 <= 0)
      instants.push({ time: epoch - mean0 / motion, label: "periapsis1" });
    const trueAnomaly: (mean: number) => number =
      ecc === 0
        ? (mean: number): number => mean
        : orbitAnomaly.prepareTrueAnomaly(ecc);
    const localTime: (t: number) => number =
      ecc < 1
        ? (t: number): number => (t - epoch) % period
        : (t: number): number => t - epoch;
    const stateAt: (nu: number) => orbitConic.IState = orbitConic.prepareState(
      mu,
      p,
      ecc,
      axes,
    );
    const turning: number = mu * Math.sqrt(mu * p);
    const start: IAutoMovieMotionFrameSample = frame(stateAt(nu0));
    function frame(state: orbitConic.IState): IAutoMovieMotionFrameSample {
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
    function at(t: number): IAutoMovieMotionFrameSample {
      if (t < epoch)
        return hold(start.transform.position, start.transform.rotation);
      if (t === epoch) return copyFrame(start);
      return frame(stateAt(trueAnomaly(mean0 + motion * localTime(t))));
    }
    return {
      success: true,
      value: {
        start: epoch,
        end: Infinity,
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
   * puts its periapsis at the node and an equatorial one (inclination within
   * 1e-8 radians of 0 or π) its node on +Z. Angles follow the direction of travel.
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
    | IAutoMovieMotionPreparationSuccess<IElements>
    | IAutoMovieEngineRefusal<RefusalKind> {
    const read: (
      position: IAutoMovieVector3,
      velocity: IAutoMovieVector3,
    ) => orbitConic.IElements = orbitConic.prepareElements(mu);
    return (
      state: IState,
    ):
      | IAutoMovieMotionPreparationSuccess<IElements>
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
   * Prepare a staged launch and gravity turn over a level pad.
   *
   * The craft climbs vertically, pitches at one degree per second from
   * `start + pitchTime`, and follows its flight direction when it overtakes
   * the commanded angle. Local +Y follows the thrust axis. Gravity is uniform
   * and drag is zero. At a stage boundary the position and velocity carry
   * through, with the next interval's mass and thrust. The exact final cutoff
   * retains the outgoing velocity for a following course.
   *
   * The plan reports `ignition`, `pitch`, and one-based `burnout<k>` and
   * `separation<k>` cues in increasing film time. Samples outside the plan
   * hold its nearest pose at rest.
   *
   * @param props The pad, stages, payload and pitch-over.
   * @returns The prepared ascent, or a refusal naming its mass, thrust,
   *   pitch, time, ground clearance or arithmetic limit.
   */
  export function ascend(
    props: IAscent,
  ):
    | IAutoMovieMotionPreparationSuccess<IAscentPlan>
    | IAutoMovieEngineRefusal<RefusalKind> {
    return prepareOrbitAscent(props);
  }

  /**
   * Plans a powered landing onto a pad.
   *
   * The quadratic thrust reaches `pad` with vertical speed `-sink` and zero
   * net acceleration at `touchdown`. The frame keeps +Y along thrust and +Z
   * as close as possible to world +Z. Thrust reads zero outside the burn.
   * The craft must stay above pad height from ignition until touchdown.
   *
   * Follows Klumpp 1974, "Apollo lunar descent guidance", NASA NTRS 19740044219.
   * Klumpp R-695, equations (8)–(11), derives the quartic position law.
   *
   * @param props The burn, the pad and the limits.
   * @returns The landing with `ignition` and `touchdown` instants. `time`
   *   refuses a touchdown at or before ignition. `ground` reports the lowest
   *   clearance in metres when the path reaches or crosses pad height early.
   *   `precision` refuses burn coefficients or bounds that overflow binary64.
   *   `thrust` and `tilt` refuse a burn outside the supplied limits.
   */
  export function land(
    props: ILanding,
  ):
    | IAutoMovieMotionPreparationSuccess<ILandingPlan>
    | IAutoMovieEngineRefusal<RefusalKind> {
    const {
      start,
      touchdown: end,
      gravity,
      sink,
      minimum,
      maximum,
      tilt,
    }: ILanding = props;
    if (end <= start)
      return refuseKernel(
        "time",
        "touchdown",
        end,
        "move touchdown after ignition",
        { minimum: start, unit: "s" },
      );
    if (sink < 0)
      return refuseKernel(
        "ground",
        "sink",
        sink,
        "give a downward touchdown speed",
        { minimum: 0, unit: "m/s" },
      );
    if (tilt <= 0 || tilt >= 90)
      return refuseKernel(
        "tilt",
        "tilt",
        tilt,
        "give a tilt strictly between 0 and 90 degrees",
        { minimum: 0, maximum: 90, unit: "°" },
      );
    const from: IState = {
      position: AutoMovieEngineVector3.copy(props.from.position),
      velocity: AutoMovieEngineVector3.copy(props.from.velocity),
    };
    const pad: IAutoMovieVector3 = AutoMovieEngineVector3.copy(props.pad);
    const duration: number = end - start;
    const inverse: number = 1 / duration;
    const terminal: IAutoMovieVector3 = { x: 0, y: -sink, z: 0 };
    const b1: IAutoMovieVector3 = { x: 0, y: sink * duration, z: 0 };
    const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      from.position,
      pad,
    );
    const displacement: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      offset,
      b1,
    );
    const slope: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      AutoMovieEngineVector3.scale(from.velocity, -duration),
      b1,
    );
    // Integrate Klumpp's quadratic in time-to-go with zero terminal acceleration.
    const b3: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      AutoMovieEngineVector3.scale(displacement, 4),
      slope,
    );
    const b4: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      slope,
      AutoMovieEngineVector3.scale(displacement, 3),
    );
    function precision(): IAutoMovieEngineRefusal<"precision"> {
      return refuseKernel(
        "precision",
        "touchdown",
        end,
        "choose a representable burn duration, displacement and thrust scale",
      );
    }

    if (!finiteVector(b1) || !finiteVector(b3) || !finiteVector(b4))
      return precision();
    const clearance: number = landingClearanceSign(b1.y, b3.y, b4.y);
    if (offset.y <= 0 || clearance <= 0) {
      let lowest: number = Math.min(offset.y, 0);
      if (clearance < 0) {
        const height: IRange | null = polynomialRange([0, b1.y, 0, b3.y, b4.y]);
        if (height === null) return precision();
        lowest = Math.min(lowest, height.minimum);
      }
      return refuseKernel(
        "ground",
        "from",
        lowest,
        "raise the initial state or choose a different touchdown second",
        { minimum: 0, unit: "m" },
      );
    }

    const weight: IAutoMovieVector3 = { x: 0, y: gravity, z: 0 };
    const linear: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      b3,
      6 * inverse ** 2,
    );
    const quadratic: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      b4,
      12 * inverse ** 2,
    );
    const size: IRange | null = polynomialRange(
      squaredQuadratic(weight, linear, quadratic),
    );
    if (size === null) return precision();
    if (
      size.minimum < minimum ** 2 ||
      size.maximum > maximum ** 2 ||
      minimum < 0 ||
      maximum < minimum
    )
      return refuseKernel(
        "thrust",
        "touchdown",
        end,
        "choose a touchdown second that keeps thrust inside its limits",
      );
    const rise: IRange | null = polynomialRange([
      gravity,
      linear.y,
      quadratic.y,
    ]);
    const tangent: number = Math.tan(tilt * DEGREE);
    const horizontal: number[] = squaredQuadratic(
      zero(),
      { x: linear.x, y: 0, z: linear.z },
      { x: quadratic.x, y: 0, z: quadratic.z },
    );
    const cone: IRange | null = polynomialRange(
      squaredQuadratic(
        { x: 0, y: gravity * tangent, z: 0 },
        { x: 0, y: linear.y * tangent, z: 0 },
        { x: 0, y: quadratic.y * tangent, z: 0 },
      ).map((value: number, i: number): number => value - horizontal[i]!),
    );
    if (rise === null || cone === null) return precision();
    if (rise.minimum <= 0 || cone.minimum < 0)
      return refuseKernel(
        "tilt",
        "touchdown",
        end,
        "choose a touchdown second that keeps thrust inside the tilt cone",
      );

    const terminalJerk: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      linear,
      -inverse,
    );
    const jerkSlope: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      quadratic,
      -2 * inverse,
    );
    const v3: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      b3,
      -3 * inverse,
    );
    const v4: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      b4,
      -4 * inverse,
    );
    if (
      !finiteVector(v3) ||
      !finiteVector(v4) ||
      !finiteVector(terminalJerk) ||
      !finiteVector(jerkSlope)
    )
      return precision();

    function acceleration(u: number): IAutoMovieVector3 {
      return AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.add(
          linear,
          AutoMovieEngineVector3.scale(quadratic, u),
        ),
        u,
      );
    }
    function frame(
      u: number,
      position: IAutoMovieVector3,
      velocity: IAutoMovieVector3,
    ): IAutoMovieMotionFrameSample {
      const net: IAutoMovieVector3 = acceleration(u);
      const force: IAutoMovieVector3 = AutoMovieEngineVector3.add(weight, net);
      const derivative: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        terminalJerk,
        AutoMovieEngineVector3.scale(jerkSlope, u),
      );
      return {
        ...thrustFrame(position, force, derivative),
        velocity,
        acceleration: net,
      };
    }
    const first: IAutoMovieMotionFrameSample = frame(
      1,
      from.position,
      from.velocity,
    );
    const last: IAutoMovieMotionFrameSample = frame(0, pad, terminal);
    const initialThrust: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      weight,
      first.acceleration,
    );
    return {
      success: true,
      value: {
        start,
        end,
        instants: [
          { time: start, label: "ignition" },
          { time: end, label: "touchdown" },
        ],
        thrust: (t: number): IAutoMovieVector3 => {
          if (t < start || t > end) return zero();
          if (t === start) return AutoMovieEngineVector3.copy(initialThrust);
          if (t === end) return AutoMovieEngineVector3.copy(weight);
          return AutoMovieEngineVector3.add(
            weight,
            acceleration((end - t) * inverse),
          );
        },
        at: (t: number): IAutoMovieMotionFrameSample => {
          if (t < start) return hold(from.position, first.transform.rotation);
          if (t === start) return copyFrame(first);
          if (t === end) return copyFrame(last);
          if (t > end) return hold(pad, last.transform.rotation);
          const u: number = (end - t) * inverse;
          const u2: number = u * u;
          const position: IAutoMovieVector3 = AutoMovieEngineVector3.add(
            pad,
            AutoMovieEngineVector3.scale(
              AutoMovieEngineVector3.add(
                b1,
                AutoMovieEngineVector3.scale(
                  AutoMovieEngineVector3.add(
                    b3,
                    AutoMovieEngineVector3.scale(b4, u),
                  ),
                  u2,
                ),
              ),
              u,
            ),
          );
          const velocity: IAutoMovieVector3 = AutoMovieEngineVector3.add(
            terminal,
            AutoMovieEngineVector3.scale(
              AutoMovieEngineVector3.add(
                v3,
                AutoMovieEngineVector3.scale(v4, u),
              ),
              u2,
            ),
          );
          return frame(u, position, velocity);
        },
      },
    };
  }

  /**
   * Plans an approach to a docking port and a straight run along its axis.
   *
   * A departure impulse targets the corridor entry. A second impulse cancels
   * relative velocity there. A monotone cubic then closes along the port axis
   * with +Z facing the port. Carry the result on the target's circular orbit.
   * The caller checks clearance from the target and other geometry during the
   * coast to the corridor. This plan constrains the straight approach.
   *
   * Uses the Clohessy–Wiltshire transition and impulsive targeting from NASA
   * NTRS 20080012645, section 3, equations (1)–(2). +X points along orbital
   * angular momentum.
   *
   * @param props The chaser, the port, the corridor and the seconds.
   * @returns The approach with `corridor` and `contact` instants. `time`
   *   refuses non-increasing times or a singular departure solve. `corridor`
   *   refuses a nonpositive length, zero axis or a contact speed outside
   *   `(0, 3 * corridor / (end - corridorTime)]`.
   */
  export function dock(
    props: IDocking,
  ):
    | IAutoMovieMotionPreparationSuccess<IAutoMovieEngineMotionPlan>
    | IAutoMovieEngineRefusal<RefusalKind> {
    const { start, corridorTime, end, rate, corridor, contact }: IDocking =
      props;
    if (corridorTime <= start)
      return refuseKernel(
        "time",
        "corridorTime",
        corridorTime,
        "put corridor entry after departure",
        { minimum: start, unit: "s" },
      );
    if (end <= corridorTime)
      return refuseKernel(
        "time",
        "end",
        end,
        "put contact after corridor entry",
        { minimum: corridorTime, unit: "s" },
      );
    if (corridor <= 0)
      return refuseKernel(
        "corridor",
        "corridor",
        corridor,
        "give a positive corridor length",
        { minimum: 0, unit: "m" },
      );
    const inverseClose: number = 1 / (end - corridorTime);
    const maximumContact: number = 3 * corridor * inverseClose;
    if (contact <= 0 || contact > maximumContact)
      return refuseKernel(
        "corridor",
        "contact",
        contact,
        "choose a closing speed the cubic can reach without reversing",
        { minimum: 0, maximum: maximumContact, unit: "m/s" },
      );
    const length: number = AutoMovieEngineVector3.length(props.axis);
    if (length === 0)
      return refuseKernel(
        "corridor",
        "axis",
        length,
        "give the port a nonzero outward axis",
      );
    const axis: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      props.axis,
      1 / length,
    );
    const point: IAutoMovieVector3 = AutoMovieEngineVector3.copy(props.port);
    const entry: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      point,
      AutoMovieEngineVector3.scale(axis, corridor),
    );
    const origin: IAutoMovieVector3 = AutoMovieEngineVector3.copy(
      props.from.position,
    );
    const duration: number = corridorTime - start;
    const coefficients: (t: number) => IClohessyWiltshire =
      prepareClohessyWiltshire(rate);
    const transfer: IClohessyWiltshire = coefficients(duration);
    const baseline: IAutoMovieVector3 = prepareCoastPosition(
      origin,
      props.from.velocity,
    )(transfer);
    const miss: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      entry,
      baseline,
    );
    const impulse: number[] | null = AutoMovieEngineMath.solveLinearSystem(
      [
        [transfer.sine, 0, 0],
        [0, transfer.sine, transfer.coupling],
        [0, -transfer.coupling, transfer.ahead],
      ],
      [miss.x, miss.y, miss.z],
    );
    if (impulse === null)
      return refuseKernel(
        "time",
        "corridorTime",
        corridorTime,
        "choose a corridor second away from a singular orbital transfer",
      );
    const velocity: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      props.from.velocity,
      { x: impulse[0]!, y: impulse[1]!, z: impulse[2]! },
    );
    const coastPosition: (step: IClohessyWiltshire) => IAutoMovieVector3 =
      prepareCoastPosition(origin, velocity);
    const along: IAutoMovieVector3 = AutoMovieEngineVector3.scale(axis, -1);
    const reference: IAutoMovieVector3 =
      Math.abs(along.y) < 1 ? { x: 0, y: 1, z: 0 } : { x: 0, y: 0, z: 1 };
    const right: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.cross(reference, along),
    );
    const rotation: IAutoMovieQuaternion =
      AutoMovieEngineMath.quaternionFromBasis(
        right,
        AutoMovieEngineVector3.cross(along, right),
        along,
      );
    const attitude: (t: number) => IDockingAttitude = prepareDockingAttitude(
      props.attitude ?? rotation,
      rotation,
      1 / duration,
    );
    const rateSquared: number = rate * rate;
    const twiceRate: number = 2 * rate;
    const normalVelocity: number = -rateSquared * origin.x;
    const radialVelocity: number =
      3 * rateSquared * origin.y + twiceRate * velocity.z;
    const alongVelocity: number = -6 * rate * origin.y;
    const coriolis: number = -twiceRate * velocity.y;
    const closeSlope: number = contact / inverseClose;
    const b2: number = 3 * corridor - 2 * closeSlope;
    const b3: number = closeSlope - 2 * corridor;
    const v2: number = -2 * b2 * inverseClose;
    const v3: number = -3 * b3 * inverseClose;
    const a2: number = -v2 * inverseClose;
    const a3: number = -2 * v3 * inverseClose;
    const firstRotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.copy(
      props.attitude ?? rotation,
    );
    const initial: IAutoMovieMotionFrameSample = {
      transform: { position: origin, rotation: firstRotation },
      velocity,
      acceleration: coastAcceleration(origin, velocity, rateSquared, twiceRate),
      angularVelocity: zero(),
    };
    const firstClose: IAutoMovieMotionFrameSample = {
      transform: { position: entry, rotation },
      velocity: zero(),
      acceleration: AutoMovieEngineVector3.scale(axis, a2 + a3),
      angularVelocity: zero(),
    };
    const last: IAutoMovieMotionFrameSample = {
      transform: { position: point, rotation },
      velocity: AutoMovieEngineVector3.scale(axis, -contact),
      acceleration: AutoMovieEngineVector3.scale(axis, a2),
      angularVelocity: zero(),
    };
    return {
      success: true,
      value: {
        start,
        end,
        instants: [
          { time: corridorTime, label: "corridor" },
          { time: end, label: "contact" },
        ],
        at: (t: number): IAutoMovieMotionFrameSample => {
          if (t < start) return hold(origin, firstRotation);
          if (t === start) return copyFrame(initial);
          if (t < corridorTime) {
            const local: number = t - start;
            const step: IClohessyWiltshire = coefficients(local);
            const position: IAutoMovieVector3 = coastPosition(step);
            const currentVelocity: IAutoMovieVector3 = {
              x: normalVelocity * step.sine + velocity.x * step.cosine,
              y: radialVelocity * step.sine + velocity.y * step.cosine,
              z:
                alongVelocity * step.deficit +
                coriolis * step.sine +
                (4 * step.cosine - 3) * velocity.z,
            };
            const current: IDockingAttitude = attitude(local);
            return {
              transform: { position, rotation: current.rotation },
              velocity: currentVelocity,
              acceleration: coastAcceleration(
                position,
                currentVelocity,
                rateSquared,
                twiceRate,
              ),
              angularVelocity: current.angularVelocity,
            };
          }
          if (t === corridorTime) return copyFrame(firstClose);
          if (t === end) return copyFrame(last);
          if (t > end) return hold(point, rotation);
          const u: number = (end - t) * inverseClose;
          return {
            transform: {
              position: AutoMovieEngineVector3.add(
                point,
                AutoMovieEngineVector3.scale(
                  axis,
                  u * (closeSlope + u * (b2 + u * b3)),
                ),
              ),
              rotation: AutoMovieEngineQuaternion.copy(rotation),
            },
            velocity: AutoMovieEngineVector3.scale(
              axis,
              -contact + u * (v2 + u * v3),
            ),
            acceleration: AutoMovieEngineVector3.scale(axis, a2 + u * a3),
            angularVelocity: zero(),
          };
        },
      },
    };
  }
}

/*
 * Radians per degree.
 */
const DEGREE: number = Math.PI / 180;

/** The extrema of a scalar polynomial on the closed unit interval. */
interface IRange {
  minimum: number;
  maximum: number;
}

/**
 * Find whether the prepared landing reaches pad height before touchdown.
 *
 * Klumpp's integrated quadratic is u (b1 + b3 u² + b4 u³), with
 * u the normalized time-to-go. Factor out touchdown at u = 0.
 * A zero sink leaves a linear factor after removing u³. With positive
 * sink, the cubic quotient's only possible interior minimum is at
 * -2 b3 / (3 b4). Clear its positive denominator and check its sign
 * on the exact dyadic coefficient grid.
 */
function landingClearanceSign(b1: number, b3: number, b4: number): -1 | 0 | 1 {
  if (b1 === 0) {
    const start: number = b3 + b4;
    if (b3 < 0 || start < 0) return -1;
    return start === 0 ? 0 : 1;
  }
  if (b3 >= 0 && b4 >= 0) return 1;
  const [linear, cubic, quartic]: bigint[] = finiteBinary64Grid([b1, b3, b4]);
  const start: bigint = linear! + cubic! + quartic!;
  if (start < 0n) return -1;
  if (cubic! < 0n && -2n * cubic! < 3n * quartic!) {
    const minimum: bigint = 27n * linear! * quartic! ** 2n + 4n * cubic! ** 3n;
    if (minimum <= 0n) return minimum < 0n ? -1 : 0;
  }
  return start === 0n ? 0 : 1;
}

/** Whether all prepared components fit in binary64. */
function finiteVector(value: IAutoMovieVector3): boolean {
  return (
    Number.isFinite(value.x) &&
    Number.isFinite(value.y) &&
    Number.isFinite(value.z)
  );
}

/** Evaluate both endpoints and all interior stationary points. */
function polynomialRange(coefficients: readonly number[]): IRange | null {
  const derivative: number[] = coefficients
    .slice(1)
    .map((value: number, index: number): number => (index + 1) * value);
  if (!Number.isFinite(coefficients[0]) || !derivative.every(Number.isFinite))
    return null;
  const times: readonly number[] = [
    0,
    1,
    ...AutoMovieEngineMath.polynomialUnitRoots(derivative),
  ];
  let minimum: number = Infinity;
  let maximum: number = -Infinity;
  for (const t of times) {
    const value: number = coefficients.reduceRight(
      (accumulator: number, coefficient: number): number =>
        accumulator * t + coefficient,
      0,
    );
    if (!Number.isFinite(value)) return null;
    minimum = Math.min(minimum, value);
    maximum = Math.max(maximum, value);
  }
  return { minimum, maximum };
}

/** Expand the squared length of a quadratic vector, in ascending powers. */
function squaredQuadratic(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  c: IAutoMovieVector3,
): number[] {
  return [
    AutoMovieEngineVector3.dot(a, a),
    2 * AutoMovieEngineVector3.dot(a, b),
    AutoMovieEngineVector3.dot(b, b) + 2 * AutoMovieEngineVector3.dot(a, c),
    2 * AutoMovieEngineVector3.dot(b, c),
    AutoMovieEngineVector3.dot(c, c),
  ];
}

/** The attitude channels of an orthonormal frame. */
interface IThrustFrame {
  transform: IAutoMovieMotionFrameSample["transform"];
  angularVelocity: IAutoMovieVector3;
}

/** Read the thrust frame and its spatial rate from its basis derivatives. */
function thrustFrame(
  position: IAutoMovieVector3,
  force: IAutoMovieVector3,
  derivative: IAutoMovieVector3,
): IThrustFrame {
  const forceLength: number = AutoMovieEngineVector3.length(force);
  const up: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    force,
    1 / forceLength,
  );
  const upRate: IAutoMovieVector3 = normalizedDerivative(
    up,
    derivative,
    forceLength,
  );
  const across: IAutoMovieVector3 = { x: up.y, y: -up.x, z: 0 };
  const acrossLength: number = Math.hypot(across.x, across.y);
  const left: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    across,
    1 / acrossLength,
  );
  const leftRate: IAutoMovieVector3 = normalizedDerivative(
    left,
    { x: upRate.y, y: -upRate.x, z: 0 },
    acrossLength,
  );
  const ahead: IAutoMovieVector3 = AutoMovieEngineVector3.cross(left, up);
  const aheadRate: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    AutoMovieEngineVector3.cross(leftRate, up),
    AutoMovieEngineVector3.cross(left, upRate),
  );
  return {
    transform: {
      position,
      rotation: AutoMovieEngineMath.quaternionFromBasis(left, up, ahead),
    },
    angularVelocity: AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.cross(left, leftRate),
          AutoMovieEngineVector3.cross(up, upRate),
        ),
        AutoMovieEngineVector3.cross(ahead, aheadRate),
      ),
      0.5,
    ),
  };
}

/** Differentiate a vector divided by its length. */
function normalizedDerivative(
  unit: IAutoMovieVector3,
  derivative: IAutoMovieVector3,
  length: number,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.subtract(
      derivative,
      AutoMovieEngineVector3.scale(
        unit,
        AutoMovieEngineVector3.dot(unit, derivative),
      ),
    ),
    1 / length,
  );
}

/** Return a fresh zero vector. */
function zero(): IAutoMovieVector3 {
  return { x: 0, y: 0, z: 0 };
}

/** Hold a prepared transform and return fresh channels. */
function hold(
  position: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
): IAutoMovieMotionFrameSample {
  return {
    transform: {
      position: AutoMovieEngineVector3.copy(position),
      rotation: AutoMovieEngineQuaternion.copy(rotation),
    },
    velocity: zero(),
    angularVelocity: zero(),
    acceleration: zero(),
  };
}

/** Snapshot a boundary sample for its reader. */
function copyFrame(
  sample: IAutoMovieMotionFrameSample,
): IAutoMovieMotionFrameSample {
  return {
    transform: {
      position: AutoMovieEngineVector3.copy(sample.transform.position),
      rotation: AutoMovieEngineQuaternion.copy(sample.transform.rotation),
    },
    velocity: AutoMovieEngineVector3.copy(sample.velocity),
    angularVelocity: AutoMovieEngineVector3.copy(sample.angularVelocity),
    acceleration: AutoMovieEngineVector3.copy(sample.acceleration),
  };
}

/** Distinct coefficients of the Clohessy–Wiltshire position transition. */
interface IClohessyWiltshire {
  cosine: number;
  deficit: number;
  sine: number;
  coupling: number;
  drift: number;
  ahead: number;
}

/** Prepare the transition of a circular target orbit, including its zero-rate limit. */
function prepareClohessyWiltshire(
  rate: number,
): (t: number) => IClohessyWiltshire {
  if (rate === 0)
    return (t: number): IClohessyWiltshire => ({
      cosine: 1,
      deficit: 0,
      sine: t,
      coupling: 0,
      drift: 0,
      ahead: t,
    });
  const inverse: number = 1 / rate;
  return (t: number): IClohessyWiltshire => {
    const angle: number = rate * t;
    const sine: number = Math.sin(angle);
    const deficit: number = 2 * Math.sin(angle / 2) ** 2;
    const shifted: number = sine - angle;
    return {
      cosine: Math.cos(angle),
      deficit,
      sine: sine * inverse,
      coupling: 2 * deficit * inverse,
      drift: 6 * shifted,
      ahead: t + 4 * shifted * inverse,
    };
  };
}

/** Carry the starting state through the position blocks of the transition. */
function prepareCoastPosition(
  position: IAutoMovieVector3,
  velocity: IAutoMovieVector3,
): (step: IClohessyWiltshire) => IAutoMovieVector3 {
  const { x: normal, y: radial, z: along }: IAutoMovieVector3 = position;
  const {
    x: normalRate,
    y: radialRate,
    z: alongRate,
  }: IAutoMovieVector3 = velocity;
  const radialDeficit: number = 3 * radial;
  return (step: IClohessyWiltshire): IAutoMovieVector3 => ({
    x: normal * step.cosine + normalRate * step.sine,
    y:
      radial +
      radialDeficit * step.deficit +
      radialRate * step.sine +
      alongRate * step.coupling,
    z:
      along +
      radial * step.drift -
      radialRate * step.coupling +
      alongRate * step.ahead,
  });
}

/** Read the rotating-frame acceleration in metres per second squared. */
function coastAcceleration(
  p: IAutoMovieVector3,
  v: IAutoMovieVector3,
  rateSquared: number,
  twiceRate: number,
): IAutoMovieVector3 {
  return {
    x: -rateSquared * p.x,
    y: 3 * rateSquared * p.y + twiceRate * v.z,
    z: -twiceRate * v.y,
  };
}

/** The docking attitude and its rate in the target's frame. */
interface IDockingAttitude {
  rotation: IAutoMovieQuaternion;
  angularVelocity: IAutoMovieVector3;
}

/** Prepare a rest-to-rest cubic along the shortest quaternion arc. */
function prepareDockingAttitude(
  from: IAutoMovieQuaternion,
  to: IAutoMovieQuaternion,
  inverse: number,
): (t: number) => IDockingAttitude {
  const first: IAutoMovieQuaternion = AutoMovieEngineQuaternion.copy(from);
  const delta: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    to,
    AutoMovieEngineQuaternion.inverse(first),
  );
  const sine: number = Math.hypot(delta.x, delta.y, delta.z);
  if (sine === 0)
    return (): IDockingAttitude => ({
      rotation: AutoMovieEngineQuaternion.copy(first),
      angularVelocity: zero(),
    });
  const sign: number = delta.w < 0 ? -1 : 1;
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    delta,
    sign / sine,
  );
  const angle: number = 2 * Math.atan2(sine, Math.abs(delta.w));
  const angleDegrees: number = angle / DEGREE;
  const rate: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    axis,
    6 * angle * inverse,
  );
  const rotate: (angle: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(axis);
  return (t: number): IDockingAttitude => {
    const u: number = t * inverse;
    return {
      rotation: AutoMovieEngineQuaternion.multiply(
        rotate(angleDegrees * u * u * (3 - 2 * u)),
        first,
      ),
      angularVelocity: AutoMovieEngineVector3.scale(rate, u * (1 - u)),
    };
  };
}
