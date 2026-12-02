import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieMotionTrajectory,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { pendingKernel } from "../internal/pendingKernel";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineGravity } from "../physics/AutoMovieEngineGravity";
import type { IAutoMovieEngineMotionPlan } from "./IAutoMovieEngineMotionPlan";
import type { IAutoMovieEngineRefusal } from "./IAutoMovieEngineRefusal";
import { refuseKernel } from "./internal/refuseKernel";

/** Rotorcraft body frames and blade angles by local seconds. */
export namespace AutoMovieEngineMotionRotorcraft {
  /** A point the craft passes. */
  export interface IWaypoint {
    /** Seconds since the plan starts, starting at zero and strictly increasing. */
    time: number;

    /** The craft's reference point, world metres. */
    position: IAutoMovieVector3;

    /** Degrees about +Y from +Z toward +X. A hover defaults to +Z. */
    heading?: number;

    /** Its velocity there, metres per second; free when absent. */
    velocity?: IAutoMovieVector3;
  }

  /** One rotor, its thrust along the craft's +Y. */
  export interface IRotor {
    /** Metres from the centre of mass in the craft's frame. */
    position: IAutoMovieVector3;

    /** The way it turns viewed from body +Y. */
    spin: "clockwise" | "counterclockwise";

    /** Thrust over speed squared, newton second squared, positive. */
    thrust: number;

    /** Positive drag moment magnitude over speed squared, N·m·s². */
    moment: number;

    /** The greatest speed, radians per second, positive. */
    speed: number;
  }

  /** A craft and the path it flies. */
  export interface IProps {
    /** At least two stationary waypoints on the hover clock. */
    waypoints: readonly IWaypoint[];

    /** The mass, kilograms, positive. */
    mass: number;

    /** Principal moments of inertia, kilogram square metres, positive. */
    inertia: IAutoMovieVector3;

    /** Four matched rotors in blade-output order. */
    rotors: readonly IRotor[];

    /** The greatest tilt, degrees, above 0 and under 90. */
    tilt: number;
  }

  /** A planned flight whose readers and instants use local seconds. */
  export interface IPlan extends IAutoMovieEngineMotionPlan {
    /** Unsigned radians per second in rotor order. Zero outside the plan. */
    rotors: (t: number) => number[];

    /** Signed degrees about body +Y since `start`, held outside the plan. */
    turns: (t: number) => number[];

    /** The greatest tilt reached, degrees. */
    tilt: number;
  }

  /** A descent without power. */
  export interface IAutorotation {
    /** Where the engine fails, world metres. */
    position: IAutoMovieVector3;

    /** The velocity there, metres per second. */
    velocity: IAutoMovieVector3;

    /** The second the engine fails on the enclosing flight's clock. */
    time: number;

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
   * Prepares a stationary quadrotor hover.
   *
   * The craft stays level at one position and heading. Four matched rotors
   * sit on two noncollinear arms centred on the centre of mass in XZ.
   * Opposite rotors spin together. The two arms counter-rotate.
   *
   * Adapts Drake a09e1934c7efe9350ce61edb978375f6c9386862,
   * `examples/quadrotor/quadrotor_plant.cc`, `StabilizingLQRController` and
   * `QuadrotorPlant::DoCalcTimeDerivatives`, BSD-3.
   *
   * Emits `waypoint1`, `waypoint2`, and later waypoint instants.
   * A rotor speed limit below the hover speed refuses as `thrust`.
   *
   * @todo Certify continuous rotor allocation and limits for moving waypoints.
   */
  export function prepare(
    props: IProps,
  ):
    | IAutoMovieMotionPreparationSuccess<IPlan>
    | IAutoMovieEngineRefusal<RefusalKind> {
    const { waypoints, rotors, mass, inertia, tilt }: IProps = props;
    if (waypoints.length < 2)
      return refuseKernel(
        "waypoints",
        "waypoints",
        waypoints.length,
        "Give at least two waypoints.",
        { minimum: 2, unit: "waypoints" },
      );
    const first: IWaypoint = waypoints[0]!;
    if (first.time !== 0)
      return refuseKernel(
        "waypoints",
        "waypoints[0].time",
        first.time,
        "Start the plan at zero.",
        { minimum: 0, maximum: 0, unit: "s" },
      );
    if (tilt <= 0 || tilt >= 90)
      return refuseKernel(
        "tilt",
        "tilt",
        tilt,
        "Use a tilt limit in (0, 90) degrees.",
      );
    if (mass <= 0)
      return refuseKernel("thrust", "mass", mass, "Give a positive mass.");
    const moment: number = Math.min(inertia.x, inertia.y, inertia.z);
    if (moment <= 0)
      return refuseKernel(
        "rotors",
        "inertia",
        moment,
        "Give positive principal moments of inertia.",
      );

    const instants: IAutoMovieMotionTrajectory.IPlanInstant[] = [];
    let heading: number | undefined;
    let end: number = first.time;
    for (let i: number = 0; i < waypoints.length; ++i) {
      const point: IWaypoint = waypoints[i]!;
      if (i > 0 && point.time <= end)
        return refuseKernel(
          "waypoints",
          `waypoints[${i}].time`,
          point.time,
          `Use a time greater than ${end} seconds.`,
        );
      if (!AutoMovieEngineVector3.equals(first.position, point.position))
        return refuseKernel(
          "waypoints",
          `waypoints[${i}].position`,
          AutoMovieEngineVector3.distance(first.position, point.position),
          "Use the same position at every hover waypoint.",
        );
      if (point.velocity !== undefined) {
        const speed: number = AutoMovieEngineVector3.length(point.velocity);
        if (speed !== 0)
          return refuseKernel(
            "waypoints",
            `waypoints[${i}].velocity`,
            speed,
            "Use zero velocity at a stationary hover waypoint.",
          );
      }
      if (point.heading !== undefined) {
        if (heading !== undefined && (point.heading - heading) % 360 !== 0)
          return refuseKernel(
            "waypoints",
            `waypoints[${i}].heading`,
            point.heading,
            "Use one heading throughout the hover.",
          );
        heading = point.heading % 360;
      }
      end = point.time;
      instants.push({ time: end, label: `waypoint${i + 1}` });
    }

    if (!isBalancedQuad(rotors))
      return refuseKernel(
        "rotors",
        "rotors",
        rotors.length,
        "Use four matched rotors on two centred arms, with opposite spins between arms.",
      );
    const force: number = (mass * AutoMovieEngineGravity.STANDARD) / 4;
    const speed: number = Math.sqrt(force / rotors[0]!.thrust);
    const degreesPerSecond: number = (speed * 180) / Math.PI;
    const readAngles: ((t: number) => number)[] = [];
    const endAngles: number[] = [];
    for (let i: number = 0; i < rotors.length; ++i) {
      const rotor: IRotor = rotors[i]!;
      if (rotor.speed < speed)
        return refuseKernel(
          "thrust",
          `rotors[${i}].speed`,
          rotor.speed,
          "Raise this rotor's speed limit or reduce the mass.",
          { minimum: speed, unit: "rad/s" },
        );
      const rate: number =
        rotor.spin === "clockwise" ? -degreesPerSecond : degreesPerSecond;
      readAngles.push((t: number): number => rate * t);
      endAngles.push(rate * end);
    }

    const position: IAutoMovieVector3 = AutoMovieEngineVector3.copy(
      first.position,
    );
    const rotation: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
        heading ?? 0,
      );
    const active: number[] = readAngles.map((): number => speed);
    const stopped: number[] = readAngles.map((): number => 0);
    return {
      success: true,
      value: {
        start: 0,
        end,
        instants,
        tilt: 0,
        at: (): IAutoMovieMotionFrameSample => ({
          transform: {
            position: AutoMovieEngineVector3.copy(position),
            rotation: AutoMovieEngineQuaternion.copy(rotation),
          },
          velocity: AutoMovieEngineVector3.create(),
          angularVelocity: AutoMovieEngineVector3.create(),
          acceleration: AutoMovieEngineVector3.create(),
        }),
        rotors: (t: number): number[] =>
          (t < 0 || t > end ? stopped : active).slice(),
        turns: (t: number): number[] => {
          if (t <= 0) return stopped.slice();
          if (t >= end) return endAngles.slice();
          return readAngles.map((read: (t: number) => number): number =>
            read(t),
          );
        },
      },
    };
  }

  /** Checks centred, opposite-spin arm pairs for the hover equilibrium. */
  function isBalancedQuad(rotors: readonly IRotor[]): boolean {
    if (rotors.length !== 4) return false;
    const reference: IRotor = rotors[0]!;
    if (reference.thrust <= 0 || reference.moment <= 0) return false;
    const clockwise: IAutoMovieVector3[] = [];
    const counterclockwise: IAutoMovieVector3[] = [];
    for (const rotor of rotors) {
      if (
        rotor.thrust !== reference.thrust ||
        rotor.moment !== reference.moment
      )
        return false;
      (rotor.spin === "clockwise" ? clockwise : counterclockwise).push(
        rotor.position,
      );
    }
    const [a, b]: IAutoMovieVector3[] = clockwise;
    const [c, d]: IAutoMovieVector3[] = counterclockwise;
    return (
      a !== undefined &&
      b !== undefined &&
      c !== undefined &&
      d !== undefined &&
      a.x === -b.x &&
      a.z === -b.z &&
      c.x === -d.x &&
      c.z === -d.z &&
      a.x * c.z !== a.z * c.x
    );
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
   * @todo Supply aircraft-specific rotor energy and thrust limits for flare and cushion.
   */
  export function autorotate(
    props: IAutorotation,
  ):
    | IAutoMovieMotionPreparationSuccess<IPlan>
    | IAutoMovieEngineRefusal<RefusalKind> {
    return pendingKernel("AutoMovieEngineMotionRotorcraft.autorotate", [props]);
  }
}
