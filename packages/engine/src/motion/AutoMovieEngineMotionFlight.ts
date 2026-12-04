import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieMotionTrajectory,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion as Quaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 as Vector } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineGravity } from "../physics/AutoMovieEngineGravity";
import { AutoMovieEngineMotionVehicle } from "./AutoMovieEngineMotionVehicle";
import type { IAutoMovieEngineMotionFlightClimb } from "./IAutoMovieEngineMotionFlightClimb";
import type { IAutoMovieEngineMotionFlightFlare } from "./IAutoMovieEngineMotionFlightFlare";
import type { IAutoMovieEngineMotionFlightLoop } from "./IAutoMovieEngineMotionFlightLoop";
import type { IAutoMovieEngineMotionFlightRoll } from "./IAutoMovieEngineMotionFlightRoll";
import type { IAutoMovieEngineMotionFlightTakeoff } from "./IAutoMovieEngineMotionFlightTakeoff";
import type { IAutoMovieEngineMotionFlightTurn } from "./IAutoMovieEngineMotionFlightTurn";
import type { IAutoMovieEngineMotionPlan } from "./IAutoMovieEngineMotionPlan";
import type { IAutoMovieEngineRefusal } from "./IAutoMovieEngineRefusal";
import { prepareFlight } from "./internal/prepareFlight";
import { refuseKernel } from "./internal/refuseKernel";

/**
 * A winged flight through the air, banked into its turns: climbs, descents,
 * loops, rolls, take-offs and landings.
 *
 * Use it for a plane, a glider, a bird or a dragon. For a helicopter or a drone
 * use `AutoMovieEngineMotionRotorcraft`, for the wings' beat
 * `AutoMovieEngineMotionWing`, and for a path on the ground
 * `AutoMovieEngineMotionTrajectoryPlanner`.
 *
 * Skill and seed change nothing here.
 */
export namespace AutoMovieEngineMotionFlight {
  /** One manoeuvre of a flight. */
  export type ILeg =
    | IAutoMovieEngineMotionFlightClimb
    | IAutoMovieEngineMotionFlightTurn
    | IAutoMovieEngineMotionFlightLoop
    | IAutoMovieEngineMotionFlightRoll
    | IAutoMovieEngineMotionFlightTakeoff
    | IAutoMovieEngineMotionFlightFlare;

  /** Where a flight starts. */
  export interface IStart {
    /** The aircraft's reference point, world metres. */
    position: IAutoMovieVector3;

    /** Degrees about +Y from +Z toward +X. */
    heading: number;

    /** The flight path's angle above level, degrees. */
    climb: number;

    /** The speed, metres per second, not negative. */
    speed: number;

    /** The film second it begins. */
    time: number;
  }

  /** A flight of legs. */
  export interface IProps {
    /** Where it starts. */
    start: IStart;

    /** The manoeuvres in order, at least one. */
    legs: readonly ILeg[];

    /** The greatest acceleration along the path, metres per second squared. */
    acceleration: number;

    /** The greatest braking, metres per second squared, positive. */
    deceleration: number;

    /** The greatest bank, degrees; unlimited when absent. */
    bank?: number;

    /** The greatest roll speed, degrees per second; unlimited when absent. */
    roll?: number;

    /** The greatest load, in weights; unlimited when absent. */
    load?: number;

    /** The nose's angle above the path, degrees; 0 when absent. */
    incidence?: number;
  }

  /** The flight at one second. */
  export interface IState {
    /** The aircraft's frame and rates. */
    frame: IAutoMovieMotionFrameSample;

    /** Metres flown. */
    distance: number;

    /** Metres per second along the path. */
    speed: number;

    /** Degrees, positive toward the left wing. */
    bank: number;

    /** The path's angle above level, degrees. */
    climb: number;

    /** The lift over the weight. */
    load: number;
  }

  /** A planned flight. */
  export interface IPlan extends IAutoMovieEngineMotionPlan {
    /** The path's length, metres. */
    length: number;

    /** Each leg's film-second span, in the legs' order. */
    legs: readonly ILegSpan[];

    /** The flight's full state at a film second. */
    state: (t: number) => IState;
  }

  /** One leg's span. */
  export interface ILegSpan {
    /** The film second it begins. */
    start: number;

    /** The film second it ends. */
    end: number;
  }

  /** A flight whose path a planned ground trajectory already gives. */
  export interface IAlong {
    /** The planned trajectory, whose curvature the bank follows. */
    plan: IAutoMovieMotionTrajectory.IPlan;

    /** The greatest bank, degrees; unlimited when absent. */
    bank?: number;
  }

  /** Why a flight is refused. */
  export type RefusalKind =
    | "legs"
    | "speed"
    | "bank"
    | "roll"
    | "load"
    | "sink";

  /**
   * Plans a flight of manoeuvres from one start.
   *
   * Each turn banks with its lateral acceleration. A change in curvature at
   * a leg boundary can step bank and load. For a level turn with a gradual
   * roll-in, author a trajectory with a transition and pass it to `along`.
   * A turn that also changes climb checks bank and load at its ends. It claims the
   * body's frame, and instants `leg<k>Start`, `rotate`, `liftoff`, `flare` and
   * `touchdown`.
   *
   * Follows the FAA Airplane Flying Handbook, FAA-H-8083-3C, chapters 4, 6, 9
   * and 10. The touchdown sink limit is supplied by the caller.
   *
   * @param props The start, the legs and the limits.
   * @returns The flight, or a refusal: `legs` (axis `legs`) for none: give one;
   *   `speed` (axis `legs[i].speed`) out of reach: use one in `feasible`;
   *   `bank`, `roll` or `load` (axis `legs[i]`) past its limit: widen the turn,
   *   lengthen the roll or slow down; `sink` (axis `legs[i].sink`) past the
   *   flare's: raise its height.
   */
  export function prepare(
    props: IProps,
  ):
    | IAutoMovieMotionPreparationSuccess<IPlan>
    | IAutoMovieEngineRefusal<RefusalKind> {
    return prepareFlight(props);
  }

  /**
   * Banks a flyer along a trajectory already planned.
   *
   * The bank is `atan(v² κ / g)` for the speed `v` and the curvature `κ`. Use
   * it for a level flight drawn as a trajectory. Authored easements vary
   * the bank with the sampled curvature. Admission checks the declared bends'
   * speeds and radii. An arbitrary sampler can exceed those values between
   * bends. For manoeuvres in height use
   * `prepare`.
   *
   * Follows the FAA Airplane Flying Handbook, FAA-H-8083-3C, chapter 3,
   * coordinated turns.
   *
   * @param props The trajectory and the greatest bank.
   * @returns The flight, or a refusal: `bank` (axis `plan`) past its limit:
   *   widen the turn or slow down.
   */
  export function along(
    props: IAlong,
  ):
    | IAutoMovieMotionPreparationSuccess<IPlan>
    | IAutoMovieEngineRefusal<RefusalKind> {
    const { plan } = props;
    const lean = AutoMovieEngineMotionVehicle.prepareLean(undefined);
    if (props.bank !== undefined)
      for (const bend of plan.bends) {
        const angle = lean({ speed: bend.speed, curvature: 1 / bend.radius });
        if (angle > props.bank)
          return refuseKernel(
            "bank",
            "plan",
            angle,
            "Widen the turn or slow down.",
            {
              maximum: props.bank,
              unit: "deg",
            },
          );
      }
    const start = plan.knots[0]!;
    const roll = Quaternion.prepareAxisAngle({ x: 0, y: 0, z: -1 });
    const state = (t: number): IState => {
      const sample = plan.at(Math.max(start, Math.min(t, plan.end)));
      const moving = t >= start && t <= plan.end;
      const speed = moving ? sample.speed : 0;
      const acceleration = moving ? sample.acceleration : 0;
      const bank = lean(sample);
      const forward = Quaternion.rotateVector(sample.placement.rotation, {
        x: 0,
        y: 0,
        z: sample.reverse ? -1 : 1,
      });
      const lateral = { x: forward.z, y: 0, z: -forward.x };
      const yawRate = (speed * sample.curvature) / Math.hypot(1, sample.grade);
      const ratio =
        (sample.speed ** 2 * sample.curvature) /
        AutoMovieEngineGravity.STANDARD;
      const rollRate =
        (2 * speed * acceleration * sample.curvature +
          speed ** 3 * sample.curvatureRate) /
        (AutoMovieEngineGravity.STANDARD * (1 + ratio ** 2));
      const signedBank = sample.reverse ? -bank : bank;
      return {
        distance: sample.distance,
        speed,
        bank: signedBank,
        climb: Math.atan(sample.grade) / Quaternion.DEG2RAD,
        load: Math.hypot(1, ratio),
        frame: {
          transform: {
            position: { ...sample.placement.translation },
            rotation: Quaternion.multiply(
              sample.placement.rotation,
              roll(signedBank),
            ),
          },
          velocity: Vector.scale(forward, speed),
          acceleration: Vector.add(
            Vector.scale(forward, acceleration),
            Vector.scale(lateral, speed * yawRate),
          ),
          angularVelocity: Vector.add(
            { x: 0, y: yawRate, z: 0 },
            Vector.scale(forward, -rollRate),
          ),
        },
      };
    };
    return {
      success: true,
      value: {
        start,
        end: plan.end,
        length: plan.length,
        instants: plan.instants,
        legs: plan.legSpans.map(({ from, span }) => ({
          start: plan.when(from),
          end: plan.when(from + span),
        })),
        state,
        at: (t) => state(t).frame,
      },
    };
  }
}
