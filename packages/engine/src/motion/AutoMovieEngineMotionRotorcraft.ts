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
import { AutoMovieEngineGravity } from "../physics/AutoMovieEngineGravity";
import type { IAutoMovieEngineMotionPlan } from "./IAutoMovieEngineMotionPlan";
import type { IAutoMovieEngineRefusal } from "./IAutoMovieEngineRefusal";
import { prepareRotorcraftAutorotation } from "./internal/prepareRotorcraftAutorotation";
import { prepareRotorcraftVariableArc } from "../internal/rotorcraft-motion/prepareRotorcraftVariableArc";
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
    /**
     * At least two waypoints on one hover or cubic flight arc. A moving arc
     * needs both endpoint velocities. Interior waypoints mark states on it.
     */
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

  /** A single-rotor descent authored for a shot. */
  export interface IAutorotation {
    /** The displayed entry position, world metres. */
    position: IAutoMovieVector3;

    /** The displayed entry velocity, world metres per second. */
    velocity: IAutoMovieVector3;

    /** The entry second on the enclosing flight's clock. */
    time: number;

    /** The ground's height, world metres. */
    ground: number;

    /** The rotor's displayed entry speed, radians per second, nonnegative. */
    speed: number;

    /** The rotor's direction viewed from body +Y. */
    spin: IRotor["spin"];

    /** Fixed heading in degrees about +Y, from +Z toward +X. */
    heading: number;

    /** Entry pitch in degrees about body +X, within [-180, 180]. */
    pitch: number;

    /** The flare marker's height above the ground, metres, positive. */
    flare: number;

    /** The shot's maximum downward arrival speed, metres per second. */
    sink: number;

    /** Flare, cushion and touchdown keys in that order. */
    keys: readonly [
      flare: IAutorotationKey,
      cushion: IAutorotationKey,
      touchdown: IAutorotationKey,
    ];
  }

  /** A body and blade cue on the enclosing flight's clock. */
  export interface IAutorotationKey {
    /** The cue's second, strictly after the preceding one. */
    time: number;

    /** World metres. Flare lies on its marker, touchdown on the ground. */
    position: IAutoMovieVector3;

    /** World metres per second, with a continuous descent between keys. */
    velocity: IAutoMovieVector3;

    /** Degrees about body +X within [-180, 180], with zero rate at the cue. */
    pitch: number;

    /** Displayed rotor speed, radians per second, nonnegative. */
    speed: number;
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
   * Prepares a fixed-heading hover or one cubic quadrotor flight arc.
   *
   * Body +Y follows acceleration minus gravity. Four matched rotors
   * sit on two noncollinear arms centred on the centre of mass in XZ.
   * Opposite rotors spin together. The two arms counter-rotate.
   *
   * The cubic matches endpoint positions and velocities. Keep rotor speeds
   * clear of their limits when the thrust direction changes, so the
   * continuous allocation check can certify them. Blade travel is integrated
   * in preparation.
   *
   * Follows Mellinger and Kumar (2011), "Minimum snap trajectory generation
   * and control for quadrotors", section III.
   *
   * Adapts Drake a09e1934c7efe9350ce61edb978375f6c9386862,
   * `examples/quadrotor/quadrotor_plant.cc`, `StabilizingLQRController` and
   * `QuadrotorPlant::DoCalcTimeDerivatives`, BSD-3.
   *
   * Emits `waypoint1`, `waypoint2`, and later waypoint instants.
   * Refuses infeasible or uncertified rotor allocation as `thrust`.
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

    const vector = AutoMovieEngineVector3;
    const last = waypoints[waypoints.length - 1]!;
    const velocity = vector.copy(first.velocity ?? vector.create());
    const acceleration =
      first.velocity && last.velocity && last.time > 0
        ? vector.scale(vector.subtract(last.velocity, velocity), 1 / last.time)
        : vector.create();
    const moving = first.velocity !== undefined && last.velocity !== undefined;
    const origin = vector.copy(first.position);
    const positionAt = (t: number): IAutoMovieVector3 =>
      vector.addScaled(
        vector.addScaled(origin, velocity, t),
        acceleration,
        0.5 * t * t,
      );
    const velocityAt = (t: number): IAutoMovieVector3 =>
      vector.addScaled(velocity, acceleration, t);

    const instants: IAutoMovieMotionTrajectory.IPlanInstant[] = [];
    let heading: number | undefined;
    let end: number = first.time;
    let variable: boolean = false;
    for (let i: number = 0; i < waypoints.length; ++i) {
      const point: IWaypoint = waypoints[i]!;
      if (i > 0 && !(point.time > end && Number.isFinite(point.time)))
        return refuseKernel(
          "waypoints",
          `waypoints[${i}].time`,
          point.time,
          `Use a time greater than ${end} seconds.`,
        );
      const expected = moving ? positionAt(point.time) : origin;
      if (!vector.equals(expected, point.position)) {
        if (!moving)
          return refuseKernel(
            "waypoints",
            `waypoints[${i}].position`,
            vector.distance(expected, point.position),
            "Give both endpoint velocities for motion.",
          );
        variable = true;
      }
      if (point.velocity !== undefined) {
        const speed: number = vector.distance(
          point.velocity,
          moving ? velocityAt(point.time) : vector.create(),
        );
        if (speed !== 0) {
          if (!moving)
            return refuseKernel(
              "waypoints",
              `waypoints[${i}].velocity`,
              speed,
              "Give both endpoint velocities for motion.",
            );
          variable = true;
        }
      }
      if (point.heading !== undefined) {
        if (heading !== undefined && (point.heading - heading) % 360 !== 0)
          return refuseKernel(
            "waypoints",
            `waypoints[${i}].heading`,
            point.heading,
            "Use one heading throughout the flight.",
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
    if (variable)
      return prepareRotorcraftVariableArc(props, instants, heading ?? 0);
    const lift = {
      ...acceleration,
      y: acceleration.y + AutoMovieEngineGravity.STANDARD,
    };
    const actualTilt = Math.atan2(Math.hypot(lift.x, lift.z), lift.y) * 180 / Math.PI;
    if (!(lift.y > 0 && actualTilt <= tilt))
      return refuseKernel("tilt", "tilt", actualTilt, "Reduce acceleration or raise the tilt limit.");
    const force = mass * vector.length(lift) / 4;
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

    const yaw = (heading ?? 0) * Math.PI / 180;
    const up = vector.normalize(lift);
    const x = vector.normalize(
      vector.cross(up, {
        x: Math.sin(yaw),
        y: -(up.x * Math.sin(yaw) + up.z * Math.cos(yaw)) / up.y,
        z: Math.cos(yaw),
      }),
    );
    const rotation: IAutoMovieQuaternion = AutoMovieEngineMath.quaternionFromBasis(
      x,
      up,
      vector.cross(x, up),
    );
    const active: number[] = readAngles.map((): number => speed);
    const stopped: number[] = readAngles.map((): number => 0);
    return {
      success: true,
      value: {
        start: 0,
        end,
        instants,
        tilt: actualTilt,
        at: (t: number): IAutoMovieMotionFrameSample => ({
          transform: {
            position: positionAt(Math.max(0, Math.min(end, t))),
            rotation: AutoMovieEngineQuaternion.copy(rotation),
          },
          velocity: t < 0 || t > end ? vector.create() : velocityAt(t),
          angularVelocity: AutoMovieEngineVector3.create(),
          acceleration: t < 0 || t > end
            ? vector.create()
            : vector.copy(acceleration),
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

  /**
   * Prepares a rotorcraft descent from authored body and blade keys.
   *
   * The entry, flare, cushion and touchdown cues follow the depicted sequence
   * in the FAA Helicopter Flying Handbook, FAA-H-8083-21B, chapter 11.
   * The plan and its readers use the enclosing flight's seconds.
   *
   * A cubic joins each pair of body positions and velocities. Pitch eases
   * between cues and blade travel integrates linearly keyed speed. Touchdown
   * reports the incoming velocity, followed by a held pose and angle.
   */
  export function autorotate(
    props: IAutorotation,
  ):
    | IAutoMovieMotionPreparationSuccess<IPlan>
    | IAutoMovieEngineRefusal<RefusalKind> {
    if (!(props.position.y - props.ground > Math.max(0, props.flare)))
      return refuseKernel(
        "height",
        "position.y",
        props.position.y,
        "Place the entry above the shot's ground and flare marker.",
      );
    return prepareRotorcraftAutorotation(props);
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
}
