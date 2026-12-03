import type {
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieMotionProfile,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineKeyframeSearch } from "../math/AutoMovieEngineKeyframeSearch";
import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineGravity } from "../physics/AutoMovieEngineGravity";
import { AutoMovieEngineMotionProfile } from "./AutoMovieEngineMotionProfile";
import type { IAutoMovieEngineRefusal } from "./IAutoMovieEngineRefusal";
import { refuseKernel } from "./internal/refuseKernel";

/**
 * How a body is turned: banked by its acceleration, slewed from one attitude to
 * another, or held to a greatest turning speed.
 *
 * Use it for aircraft, drones, birds, spacecraft and any joint whose turning
 * speed is bounded. For a two-wheeler's lean use
 * `AutoMovieEngineMotionVehicle.prepareLean`, and for a rotation between keys
 * `AutoMovieEngineMotionKeyCurve.prepareRotation`.
 *
 * Skill and seed change nothing here.
 */
export namespace AutoMovieEngineMotionAttitude {
  /** A body carried by one force along its own up axis. */
  export interface ICoordinated {
    /** The body's acceleration, world metres per second squared. */
    acceleration: IAutoMovieVector3;

    /** The world direction the nose points along, any nonzero length. */
    forward: IAutoMovieVector3;
  }

  /** A coordinated attitude. */
  export interface ICoordinatedResult {
    /**
     * The attitude: +Y along the carrying force and +Z as near `forward` as
     * that leaves.
     */
    rotation: IAutoMovieQuaternion;

    /** The angle of +Y from straight against gravity, degrees, 0 to 180. */
    tilt: number;

    /**
     * The bank about the nose, degrees, positive toward the body's left; 0 with
     * the nose along gravity.
     */
    bank: number;

    /** The carrying force over the weight; 1 in level unaccelerated flight. */
    load: number;
  }

  /** Why a coordinated attitude is refused. */
  export type CoordinatedRefusal = "freefall" | "forward";

  /**
   * Turns a body so the force along its up axis gives it its acceleration.
   *
   * A level turn of curvature `κ` at speed `v` banks by `atan(v² κ / g)`. A
   * body accelerating level at `a` tilts by `atan(a / g)`.
   *
   * Follows the flat outputs of Mellinger and Kumar 2011, "Minimum snap
   * trajectory generation and control for quadrotors", section III.
   *
   * @param source Gravity, copied in world metres per second squared.
   * @returns The reader of an acceleration and nose direction: the attitude, or
   *   a refusal: `freefall` when the acceleration is gravity's own, which
   *   leaves no force (keep the attitude before it); `forward` when the nose
   *   lies along the force (give another direction).
   */
  export function prepareCoordinated(
    source: IAutoMovieVector3 = AutoMovieEngineGravity.DOWN,
  ): (
    props: ICoordinated,
  ) =>
    | IAutoMovieMotionPreparationSuccess<ICoordinatedResult>
    | IAutoMovieEngineRefusal<CoordinatedRefusal> {
    const gravity: IAutoMovieVector3 = AutoMovieEngineVector3.copy(source);
    const weight: number = AutoMovieEngineVector3.length(gravity);
    const against: IAutoMovieVector3 | undefined =
      weight === 0
        ? undefined
        : AutoMovieEngineVector3.scale(gravity, -1 / weight);
    return (
      props: ICoordinated,
    ):
      | IAutoMovieMotionPreparationSuccess<ICoordinatedResult>
      | IAutoMovieEngineRefusal<CoordinatedRefusal> => {
      const force: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        props.acceleration,
        gravity,
      );
      const size: number = AutoMovieEngineVector3.length(force);
      // A difference no larger than the rounding of its operands has no direction.
      if (
        !(
          size >
          Number.EPSILON *
            Math.max(weight, AutoMovieEngineVector3.length(props.acceleration))
        )
      )
        return refuseKernel(
          "freefall",
          "acceleration",
          size,
          "Keep the attitude before the fall: in free fall no force sets one.",
        );
      const up: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
        force,
        1 / size,
      );
      const across: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
        up,
        AutoMovieEngineVector3.normalize(props.forward),
      );
      const sine: number = AutoMovieEngineVector3.length(across);
      if (!(sine > Number.EPSILON))
        return refuseKernel(
          "forward",
          "forward",
          sine,
          "Give a nose direction off the carrying force's line.",
        );
      const left: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
        across,
        1 / sine,
      );
      const nose: IAutoMovieVector3 = AutoMovieEngineVector3.cross(left, up);
      const upright: IAutoMovieVector3 = against ?? up;
      // The bank is read between the body's left and the level left, both square
      // to the nose: turning left lowers the body's left side.
      const level: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
        upright,
        nose,
      );
      return {
        success: true,
        value: {
          rotation: AutoMovieEngineMath.quaternionFromBasis(left, up, nose),
          tilt:
            Math.atan2(
              AutoMovieEngineVector3.length(
                AutoMovieEngineVector3.cross(upright, up),
              ),
              AutoMovieEngineVector3.dot(upright, up),
            ) / AutoMovieEngineQuaternion.DEG2RAD,
          bank:
            AutoMovieEngineVector3.length(level) > Number.EPSILON
              ? Math.atan2(
                  AutoMovieEngineVector3.dot(up, level),
                  AutoMovieEngineVector3.dot(left, level),
                ) / AutoMovieEngineQuaternion.DEG2RAD
              : 0,
          load: size / weight,
        },
      };
    };
  }

  /** A rest-to-rest turn from one attitude to another. */
  export interface ISlew {
    /** The attitude turned from. */
    from: IAutoMovieQuaternion;

    /** The attitude turned to. */
    to: IAutoMovieQuaternion;

    /** The film second the turn begins. */
    start: number;

    /** The greatest turning speed, degrees per second, positive. */
    rate: number;

    /**
     * The greatest change of turning speed, degrees per second squared,
     * positive.
     */
    acceleration: number;

    /** The greatest jerk, degrees per second cubed, positive. */
    jerk: number;
  }

  /** A rotation with its turning speed. */
  export interface IState {
    /** The rotation, a unit quaternion. */
    rotation: IAutoMovieQuaternion;

    /** The angular velocity, a world axis scaled by radians per second. */
    angularVelocity: IAutoMovieVector3;
  }

  /** A prepared turn. */
  export interface ISlewPlan {
    /** The film second the turn begins. */
    start: number;

    /** The film second it ends at rest. */
    end: number;

    /** The angle turned, degrees, 0 to 180. */
    angle: number;

    /**
     * The attitude at a film second, at rest outside the turn.
     *
     * @param t Film seconds.
     * @returns A fresh state.
     */
    at: (t: number) => IState;
  }

  /**
   * Turns a body between two attitudes about one fixed axis, from rest to rest
   * and within its limits.
   *
   * It takes the shorter way round. The angle runs on the jerk-limited profile
   * of `AutoMovieEngineMotionProfile`. No refusal.
   *
   * Follows the eigenaxis rotation of Wie 2008, Space Vehicle Dynamics and
   * Control, section 7.3.
   *
   * @param props The two attitudes, the start and the limits.
   * @returns The prepared turn.
   */
  export function prepareSlew(props: ISlew): ISlewPlan {
    const start: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
      props.from,
    );
    const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(
        props.to,
        AutoMovieEngineQuaternion.inverse(start),
      ),
    );
    const sign: number = turn.w < 0 ? -1 : 1;
    const sine: number = Math.hypot(turn.x, turn.y, turn.z);
    const axis: IAutoMovieVector3 =
      sine === 0
        ? { x: 0, y: 1, z: 0 }
        : AutoMovieEngineVector3.scale(turn, sign / sine);
    const angle: number =
      (2 * Math.atan2(sine, sign * turn.w)) / AutoMovieEngineQuaternion.DEG2RAD;
    const about: (angleDeg: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle(axis);
    const profile: IAutoMovieMotionProfile.IPlan =
      AutoMovieEngineMotionProfile.prepare({
        type: "jerk-limited",
        from: 0,
        to: angle,
        start: props.start,
        rate: props.rate,
        acceleration: props.acceleration,
        jerk: props.jerk,
      });
    return {
      start: profile.start,
      end: profile.end,
      angle,
      at: (t: number): AutoMovieEngineMotionAttitude.IState => {
        const state: IAutoMovieMotionProfile.IState = profile.at(t);
        return {
          rotation: AutoMovieEngineQuaternion.normalize(
            AutoMovieEngineQuaternion.multiply(
              about(state.value),
              start,
            ),
          ),
          angularVelocity: AutoMovieEngineVector3.scale(
            axis,
            state.rate * AutoMovieEngineQuaternion.DEG2RAD,
          ),
        };
      },
    };
  }

  /** Rotations held to a greatest turning speed over a window. */
  export interface ILimit {
    /**
     * The asked rotations at a film second, one per joint, always in the same
     * order.
     */
    rotations: (t: number) => readonly IAutoMovieQuaternion[];

    /** Each joint's greatest turning speed, degrees per second, positive. */
    speeds: readonly number[];

    /** The film second the limit begins; the asked rotations hold there. */
    start: number;

    /** The film second the limit ends, after `start`. */
    end: number;

    /** Seconds between the limited keys; 1/240 when absent. */
    step?: number;
  }

  /** A limited set of joints. */
  export interface ILimited {
    /**
     * The limited rotations at a film second, in the joints' order.
     *
     * @param t Film seconds. Before `start` and after `end`, reads the asked
     *   rotations.
     * @returns Fresh unit quaternions.
     */
    at: (t: number) => IAutoMovieQuaternion[];

    /** Each joint's greatest lag behind its asked rotation, degrees. */
    lag: readonly number[];

    /**
     * Each joint's remaining lag at `end`, degrees. A positive value
     * measures the jump to a continuous requested path after the window.
     */
    remaining: readonly number[];
  }

  /**
   * Caps each joint's speed on a window of prepared shortest arcs.
   *
   * Each key advances toward its sampled requested rotation by at most the
   * cap times the key spacing. Constant-speed arcs give the same cap between
   * keys. Lag is measured at keys. The window includes both endpoint values.
   *
   * Follows Godot's `LimitAngularVelocityModifier3D` (Godot 7c97c297793c,
   * `scene/3d/limit_angular_velocity_modifier_3d.cpp`,
   * `LimitAngularVelocityModifier3D::_process_modification` (MIT).
   *
   * @param props The asked rotations, their caps and the window.
   * @returns The limited rotations and each joint's lag.
   */
  export function prepareLimit(props: ILimit): ILimited {
    const step: number = props.step ?? 1 / 240;
    const { start, end, rotations, speeds }: ILimit = props;
    // A last span shorter than rounding joins the one before it.
    const spans: number = Math.max(
      1,
      Math.ceil(((end - start) / step) * (1 - Number.EPSILON)),
    );
    const times: number[] = Array.from(
      { length: spans + 1 },
      (_: unknown, k: number): number => (k === spans ? end : start + k * step),
    );
    let current: IAutoMovieQuaternion[] =
      rotations(start).map(AutoMovieEngineQuaternion.copy);
    const between: ((t: number) => IAutoMovieQuaternion[])[] = [];
    const lag: number[] = speeds.map((): number => 0);
    let remaining: number[] = lag;
    for (let k: number = 1; k <= spans; ++k) {
      const behind: number[] = [];
      const next: IAutoMovieQuaternion[] = [];
      const segmentStart: number = times[k - 1]!;
      const duration: number = times[k]! - segmentStart;
      const arcs: ((u: number) => IAutoMovieQuaternion)[] =
        rotations(times[k]!).map(
          (
            asked: IAutoMovieQuaternion,
            joint: number,
          ): ((u: number) => IAutoMovieQuaternion) => {
            const last: IAutoMovieQuaternion = current[joint]!;
            const relative: IAutoMovieQuaternion =
              AutoMovieEngineQuaternion.multiply(
                AutoMovieEngineQuaternion.inverse(last),
                asked,
              );
            const sign: number = relative.w < 0 ? -1 : 1;
            const gap: number =
              (2 * Math.atan2(
                Math.hypot(relative.x, relative.y, relative.z),
                Math.abs(relative.w),
              )) / AutoMovieEngineQuaternion.DEG2RAD;
            const turn: number = Math.min(gap, speeds[joint]! * duration);
            const delay: number = gap - turn;
            behind.push(delay);
            lag[joint] = Math.max(lag[joint]!, delay);

            // The shortest relative axis turns at a constant rate. The same
            // arc determines both its limited key and every interior read.
            const about: (angle: number) => IAutoMovieQuaternion =
              AutoMovieEngineQuaternion.prepareAxisAngle(relative);
            const signedTurn: number = sign * turn;
            const read = (u: number): IAutoMovieQuaternion =>
              u === 0 || signedTurn === 0
                ? AutoMovieEngineQuaternion.copy(last)
                : AutoMovieEngineQuaternion.normalize(
                    AutoMovieEngineQuaternion.multiply(
                      last,
                      about(signedTurn * u),
                    ),
                  );
            next.push(
              turn < gap ? read(1) : AutoMovieEngineQuaternion.copy(asked),
            );
            return read;
          },
        );
      between.push(
        (t: number): IAutoMovieQuaternion[] => {
          const u: number = (t - segmentStart) / duration;
          return arcs.map(
            (arc: (u: number) => IAutoMovieQuaternion): IAutoMovieQuaternion =>
              arc(u),
          );
        },
      );
      current = next;
      remaining = behind;
    }
    const segment: (t: number) => number =
      AutoMovieEngineKeyframeSearch.prepareSegment(
        times.length,
        (index: number): number => times[index]!,
        "next",
      );
    const terminal: readonly IAutoMovieQuaternion[] = current;
    return {
      at: (t: number): IAutoMovieQuaternion[] => {
        if (!(start <= t && t <= end))
          return rotations(t).map(AutoMovieEngineQuaternion.copy);
        if (t === end) return terminal.map(AutoMovieEngineQuaternion.copy);
        return between[segment(t)]!(t);
      },
      lag,
      remaining,
    };
  }
}
