import type { IAutoMovieMotionError } from "../../../../errors/IAutoMovieMotionError";
import type { IAutoMovieResult } from "../../../../errors/IAutoMovieResult";
import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";
import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionHumanSideRule } from "../../../command/IAutoMovieMotionHumanSideRule";
import type { IAutoMovieMotionFrameTarget } from "../../../frame/IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionFrameTargetSite } from "../../../frame/IAutoMovieMotionFrameTargetSite";
import type { IAutoMovieMotionHumanBase } from "../../authoring/IAutoMovieMotionHumanBase";
import type { IAutoMovieMotionHumanContactWindowGround } from "../../contact/IAutoMovieMotionHumanContactWindowGround";
import type { IAutoMovieMotionHumanContactWindowPropSupport } from "../../contact/IAutoMovieMotionHumanContactWindowPropSupport";
import type { IAutoMovieMotionHumanPreparedPart } from "../../performance/IAutoMovieMotionHumanPreparedPart";
import type { IAutoMovieHumanPostureRotation } from "../../posture/IAutoMovieHumanPostureRotation";
import type { IAutoMovieMotionHumanPosture } from "../../posture/IAutoMovieMotionHumanPosture";
import type { IAutoMovieMotionHumanPhases } from "../../timing/IAutoMovieMotionHumanPhases";
import type { IAutoMovieMotionHumanExerciseKey } from "../activity/IAutoMovieMotionHumanExerciseKey";
import type { IAutoMovieMotionHumanFlightCarried } from "./IAutoMovieMotionHumanFlightCarried";
import type { IAutoMovieMotionHumanFlightCourse } from "./IAutoMovieMotionHumanFlightCourse";
import type { IAutoMovieMotionHumanFlightFallen } from "./IAutoMovieMotionHumanFlightFallen";
import type { IAutoMovieMotionHumanFlightImpulse } from "./IAutoMovieMotionHumanFlightImpulse";
import type { IAutoMovieMotionHumanFlightLeapt } from "./IAutoMovieMotionHumanFlightLeapt";
import type { IAutoMovieMotionHumanFlightMomentum } from "./IAutoMovieMotionHumanFlightMomentum";
import type { IAutoMovieMotionHumanFlightRebound } from "./IAutoMovieMotionHumanFlightRebound";
import type { IAutoMovieMotionHumanFlightTethered } from "./IAutoMovieMotionHumanFlightTethered";
import type { IAutoMovieMotionHumanFlightTurns } from "./IAutoMovieMotionHumanFlightTurns";
import type { IAutoMovieMotionHumanFlightVelocity } from "./IAutoMovieMotionHumanFlightVelocity";

/**
 * A performer's airborne interval expressed as shares of the action's duration,
 * with its angular-momentum or requested-turn specification. Performance flight
 * planning resolves the declared rotation independently of evaluation order.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanFlight {
  /** Take-off, a share of the action's duration. */
  start: number;

  /** Touchdown, a share of the action's duration, after `from`. */
  end: number;

  /**
   * The whole-body angular momentum about the centre of mass: given, world kg
   * m²/s, or solved from the turns the flight must make
   * (`AutoMovieCoreMotionAirborneTakeoff`).
   */
  momentum:
    | IAutoMovieMotionHumanFlightMomentum
    | IAutoMovieMotionHumanFlightTurns;

  /**
   * What the landing requires of the rotation the flight hands back, when the
   * action that declares the flight lands on a known geometry. Absent, the
   * landing takes the flight's rotation as it comes.
   */
  touchdown?: IAutoMovieMotionHumanFlight.ITouchdown;
}

/** Companion types of {@link IAutoMovieMotionHumanFlight}. */
export namespace IAutoMovieMotionHumanFlight {
  /**
   * The landing's requirement on the handed-back rotation: whether the ground
   * phase already adopts the terminal yaw, how far the physical shooting may
   * miss, and the check of the rotation actually received.
   */
  export interface ITouchdown {
    /** Whether the ground phase already adopts the terminal yaw. */
    turnedLanding: boolean;

    /**
     * Physical shooting residual limit in radians, derived from the
     * displacement budget.
     */
    angularTolerance: number;

    /**
     * Admit the actual rigid rotation received from the flight pass.
     *
     * @param rotation The rotation the flight hands back.
     */
    check(
      rotation: IAutoMovieHumanPostureRotation,
    ): IAutoMovieResult<
      IAutoMovieHumanPostureRotation,
      IAutoMovieMotionError,
      null
    >;
  }

  /**
   * What gives the body its velocity as a flight opens: the velocity itself in
   * world m/s, the course it must fly, a moving support it leaves, a bed that
   * throws it back, or a blow.
   */
  export type ILaunch =
    | IAutoMovieVector3
    | IAutoMovieMotionHumanFlightCourse
    | IAutoMovieMotionHumanFlightCarried
    | IAutoMovieMotionHumanFlightRebound
    | IAutoMovieMotionHumanFlightImpulse;

  /** A take-off apex scaled to the thigh and shank's combined length. */
  export interface ILegApex {
    /** The body measurement used to scale the apex. */
    type: "leg-length";

    /**
     * The positive share of the measurement.
     * @exclusiveMinimum 0
     */
    share: number;
  }

  /**
   * The ballistic flight asked of `AutoMovieMotionHumanFlight.solve`: from
   * one point to another, under standard gravity, with either the apex or the
   * flight time stated (exactly one of the two).
   */
  export interface ISolve {
    /**
     * Where the flight leaves: the point that flies (the body's centre of
     * mass, a hand), read at the action's start. Use "support" for the
     * point under the entry root on the standing feet's level surface.
     */
    start: IAutoMovieMotionFrameTarget | "support";

    /**
     * Where the flight arrives, read at the action's start: a landing
     * surface's point, a rim the hands reach.
     */
    end: IAutoMovieMotionFrameTarget;

    /**
     * The highest point's height above `from`, metres or a share of the
     * performer's leg length; positive, and at least the rise to `to`.
     * Absent when `duration` is given.
     *
     * @exclusiveMinimum 0
     */
    apex?: number | ILegApex;

    /**
     * The flight's seconds from `from` to `to`; positive. Absent when `apex`
     * is given.
     * @exclusiveMinimum 0
     */
    duration?: number;
  }

  /** A ballistic flight solved in closed form. */
  export interface ISolved {
    /** The take-off velocity, world metres per second, +Y up. */
    velocity: IAutoMovieVector3;

    /** The flight's seconds from `from` to `to`. */
    duration: number;
  }

  /**
   * A trampoline bed and the bouncing on it, as
   * `AutoMovieMotionHumanFlight.bounced` sizes it and
   * `AutoMovieMotionHumanFlight.bounce` performs it.
   */
  export interface IBed {
    /**
     * The bed's surface at rest: origin on it under the feet, +Y up. Read at
     * the action's start.
     */
    bed: IAutoMovieMotionFrameTarget;

    /** The bed's spring, a stiffening spring of the deflection. */
    stiffness: IStiffness;

    /**
     * The share of the landing's energy the bed and legs return, in (0, 1].
     * @exclusiveMinimum 0
     * @maximum 1
     */
    keep: number;

    /**
     * The metres of apex height the legs add at each contact; positive. The
     * first flight, from a standing push, rises this high.
     * @exclusiveMinimum 0
     */
    push: number;

    /**
     * The highest apex, metres above the bed at rest; positive, at most
     * `push / (1 - keep)`. The apexes build up to it and then hold.
     * @exclusiveMinimum 0
     */
    apex: number;

    /**
     * The flights, a whole number of at least 1.
     * @minimum 1
     * @multipleOf 1
     */
    count: number;
  }

  /**
   * A trampoline bed's spring: the force `K1 x + K3 x³` at deflection `x`
   * (Jaques 2008).
   */
  export interface IStiffness {
    /**
     * `K1`, newtons per metre; positive.
     * @exclusiveMinimum 0
     */
    linear: number;

    /**
     * `K3`, newtons per cubic metre; not negative.
     *
     * @minimum 0
     */
    cubic: number;
  }

  /**
   * A bout's timing from `AutoMovieMotionHumanFlight.bounced`: seconds from
   * the bout's start, one entry per flight in order.
   */
  export interface IBounced {
    /** The bout's seconds, from the first push to standing on the bed. */
    duration: number;

    /** Each flight's take-off second. */
    takeoffs: number[];

    /** Each flight's apex second. */
    apexes: number[];

    /** Each flight's touchdown second. */
    touchdowns: number[];

    /** Each flight's apex height, metres above the bed at rest. */
    heights: number[];
  }

  /**
   * A trampoline bout performed by `AutoMovieMotionHumanFlight.bounce`.
   *
   * @template Instant The instants the phases name.
   */
  export interface IBounce<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends IBed {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The instant the first push starts. */
    start: Instant;

    /**
     * The instant the body stands still on the bed after the last landing;
     * at least `bounced`'s `seconds` after `from`.
     */
    end: Instant;
  }

  /** What launches a struck or thrown body (`AutoMovieMotionHumanFlight.impact`). */
  export type IImpactLaunch =
    | IAutoMovieMotionHumanFlightImpulse
    | IAutoMovieMotionHumanFlightVelocity;

  /**
   * A body launched through the air onto one of its parts
   * (`AutoMovieMotionHumanFlight.impact`).
   *
   * @template Instant The instants the phases name.
   */
  export interface IImpact<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** What launches the body. */
    launch: IImpactLaunch;

    /** The launch acts. */
    start: Instant;

    /** The landing part touches. */
    time: Instant;

    /** The body rests on it, or hands over to a roll or slide. */
    end: Instant;

    /** The part that lands. */
    land: "back" | "leftSide" | "rightSide" | "front" | "hands" | "feet";

    /** The surface landed on; the ground under the flight when absent. */
    target?: IAutoMovieMotionFrameTarget;

    /** Whole-body postures in the air; the launch's own response when absent. */
    keys?: readonly IAutoMovieMotionHumanBase.ISupportKey<Instant>[];
  }

  /** A leap from a seat, as `AutoMovieMotionHumanFlight.measureLeap` takes it. */
  export interface IMeasureLeap {
    /** The moving support left: a swing's seat, a horse or a vehicle. */
    seat: IAutoMovieMotionFrameTargetSite;

    /** Seconds from the action's start at which it is left. */
    time: number;

    /** Velocity the push adds in the seat's frame, m/s; none when absent. */
    push?: IAutoMovieVector3;
  }

  /** `measureLeap`'s result. */
  export type ILeapMeasure = IAutoMovieResult<IAutoMovieMotionHumanFlightLeapt, IAutoMovieMotionError, null>;

  /**
   * A leap from a moving support (`AutoMovieMotionHumanFlight.leap`).
   *
   * @template Instant The instants the phases name.
   */
  export interface ILeap<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends Omit<IMeasureLeap, "time"> {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The seat is left. */
    start: Instant;

    /** The feet touch, as `measureLeap` times it. */
    time: Instant;

    /** The body stands. */
    end: Instant;
  }

  /** A fall on a cord, as `AutoMovieMotionHumanFlight.measureTether` takes it. */
  export interface IMeasureTether {
    /** Where the cord is fixed. */
    anchor: IAutoMovieMotionFrameTarget;

    /**
     * The cord's unstretched length, metres, positive.
     * @exclusiveMinimum 0
     */
    length: number;

    /**
     * The cord's stiffness, newtons per metre, positive.
     * @exclusiveMinimum 0
     */
    stiffness: number;

    /**
     * The cord's damping ratio, 0 to 1; 0.1 when absent.
     * @minimum 0
     * @maximum 1
     */
    damping?: number;
  }

  /** `measureTether`'s result. */
  export type ITetherMeasure = IAutoMovieResult<IAutoMovieMotionHumanFlightTethered, IAutoMovieMotionError, null>;

  /**
   * A fall on an elastic cord (`AutoMovieMotionHumanFlight.tether`).
   *
   * @template Instant The instants the phases name.
   */
  export interface ITether<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends IMeasureTether {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The body leaves its support. */
    start: Instant;

    /** The motion's end; the body may still oscillate. */
    end: Instant;

    /** The velocity at `from`, world m/s; at rest when absent. */
    velocity?: IAutoMovieVector3;
  }

  /** A take-off apex that also grows with how far the course travels level. */
  export interface ITravelApex {
    /** The variant's tag. */
    type: "travel";

    /**
     * Hip heights above `start`.
     *
     * @minimum 0
     */
    hipHeight: number;

    /**
     * The share of the course's level travel added to them.
     *
     * @minimum 0
     */
    share: number;
  }

  /**
   * The body's course while nothing it stands on or holds carries it.
   *
   * @template Instant The instants of the enclosing clock.
   */
  export interface IAirborne<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The body leaves its support. */
    start: Instant;

    /** The body touches down or enters water, or its hands catch a hold. */
    end: Instant;

    /**
     * The point that flies, read at `start`; the root keeps its offset from it.
     * The root itself when absent.
     */
    point?: IAutoMovieMotionFrameTarget;

    /**
     * What launches the body. When absent, the flight joins the postures
     * beneath it at `start` and `end`, so it meets a hang or a landing stance.
     */
    launch?: ILaunch;

    /**
     * Gravity's acceleration in m/s²: standard gravity when absent, 0 for a
     * weightless drift.
     *
     * @minimum 0
     */
    gravity?: number;

    /**
     * The ground, mat or water met at `end`, origin on it, +Y its normal. The
     * take-off's own level when absent.
     */
    land?: IAutoMovieMotionFrameTarget;

    /**
     * What meets it: the flying point, the soles, the leading hand, or the lowest
     * point of the body. The flying point when absent, and the soles of a body
     * that turns.
     */
    landing?: "point" | "feet" | "hands" | "body";

    /**
     * Whether the flight must arrive at the landing frame's origin or only at
     * its height. `frame` when absent.
     */
    landingPlacement?: "frame" | "height";

    /** The turns made on the way; none when absent. */
    turns?: ITurns;

    /** The shape held between `closed` and `open`; the entered one when absent. */
    shape?: IAutoMovieMotionHumanExerciseKey.IShape;

    /**
     * How far each free foot lifts above its straight path at mid-flight, a share
     * of the hip height. None when absent.
     *
     * @minimum 0
     */
    lift?: number;

    /** The shape is reached; a fifth of the flight in when absent. */
    closed?: Instant;

    /** The body opens for the landing; a fifth before `end` when absent. */
    open?: Instant;

    /** The shape the body arrives in, as a dive's entry; free when absent. */
    arrival?: IArrival;
  }

  /**
   * A flight with somersaults or twists, in a named shape
   * (`AutoMovieMotionHumanFlight.rotate`).
   *
   * @template Instant The instants of the enclosing clock.
   */
  export interface IRotate<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends Omit<IAirborne<Instant>, "turns" | "shape"> {
    /** The turns made on the way. */
    turns: ITurns;

    /** The shape held between `closed` and `open`. */
    shape: Shape;
  }

  /** Turns made in the air. */
  export interface ITurns {
    /**
     * Turns, positive to tip the head forward, or toward the performer's left
     * about the sagittal axis. `hipFirst` turns backward, up to
     * a quarter turn, so the pelvis reaches the ground before any other part.
     */
    somersaults: number | "hipFirst";

    /** Twists, positive to the left. 0 when absent. */
    twists?: number;

    /** The axis somersaulted about: side to side, or front to back. */
    axis?: "transverse" | "sagittal";
  }

  /** A flight's body shape: straight, tucked, piked, straddled or arched. */
  export type Shape = "straight" | "tuck" | "pike" | "straddle" | "arch";

  /**
   * A body shape in the air: the whole body's pitch in degrees, 180 head down,
   * and its joint angles. The flight places it along the launch's heading.
   */
  export type AirborneShape = Pick<IAutoMovieMotionHumanPosture, "pitch" | "joints">;

  /** The shape a flight arrives in. */
  export interface IArrival {
    /** The shape. */
    shape: AirborneShape;

    /**
     * Seconds the body already holds it before the flight ends.
     *
     * @exclusiveMinimum 0
     */
    held: number;
  }

  /**
   * A fall that air, a canopy or a line slows (`AutoMovieMotionHumanFlight.fall`).
   *
   * @template Instant The instants of the enclosing clock.
   */
  export interface IFall<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The body leaves its support. */
    start: Instant;

    /** The canopy starts to inflate; required with a canopy. */
    open?: Instant;

    /** The feet touch, or the motion ends with the body still on its cord. */
    end: Instant;

    /** The exit velocity, world metres per second; at rest when absent. */
    velocity?: IAutoMovieVector3;

    /** Frontal drag area `Cd A` of the falling shape, m²; no drag when absent. */
    drag?: number;

    /** The canopy; none when absent. */
    canopy?: ICanopy;

    /** The line that stops the fall; none when absent. */
    line?: ILine;

    /** Where the body lands; the ground below the exit when absent. */
    land?: IAutoMovieMotionFrameTarget;

    /** Whole-body postures over the fall; the entry's when absent. */
    keys?: readonly IAutoMovieMotionHumanBase.ISupportKey<Instant>[];
  }

  /** A parachute. */
  export interface ICanopy {
    /**
     * Metres above the landing at which it opens, positive.
     * @exclusiveMinimum 0
     */
    height: number;

    /**
     * Inflated drag area `Cd A`, m², positive.
     * @exclusiveMinimum 0
     */
    drag: number;

    /**
     * Seconds to inflate, positive.
     * @exclusiveMinimum 0
     */
    inflation: number;
  }

  /** A line that takes a falling body's weight. */
  export interface ILine {
    /**
     * Where an elastic cord is fixed, straight above the body. A line paid out
     * from out of sight when absent.
     */
    anchor?: IAutoMovieMotionFrameTarget;

    /**
     * How far the body falls free before the line pulls, metres.
     * @exclusiveMinimum 0
     */
    slack: number;

    /** The cord's elasticity; an inelastic line when absent. */
    stretch?: IStretch;

    /**
     * The hardest braking an inelastic line may apply, metres per second
     * squared; twice standard gravity (19.6) when absent.
     */
    deceleration?: number;

    /**
     * The root's height above the floor where an inelastic line holds the body
     * still before lowering it to the floor, metres.
     *
     * @minimum 0
     */
    stop?: number;

    /** Seconds the body hangs still at the stop; 0.4 when absent. */
    hold?: number;
  }

  /** An elastic cord's pull. */
  export interface IStretch {
    /**
     * The cord's stiffness, newtons per metre, positive.
     * @exclusiveMinimum 0
     */
    stiffness: number;

    /**
     * The cord's damping ratio, 0 to 1; 0.1 when absent.
     * @minimum 0
     * @maximum 1
     */
    damping?: number;
  }

  /**
   * A push off the ground into the air (`AutoMovieMotionHumanFlight.takeoff`),
   * from a stance, a running step or the touchdown of an earlier flight.
   *
   * @template Instant The instants of the enclosing clock.
   */
  export interface ITakeoff<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /**
     * The body starts down into its crouch. The pushing feet already stand, or
     * touch down here with the velocity of the motion beneath.
     */
    start: Instant;

    /** The knees are deepest and the push starts. Timed by the push when absent. */
    lowest?: Instant;

    /**
     * The share of the push spent lowering, instead of `lowest`.
     *
     * @exclusiveMinimum 0
     * @exclusiveMaximum 1
     */
    descent?: number;

    /** The last foot leaves. */
    time: Instant;

    /** The feet that push: both, the only bearing one, or the one a rule names. */
    feet: "both" | AutoMovieHumanSide | IAutoMovieMotionHumanSideRule;

    /** What the feet push off; what they already stand on when absent. */
    support?:
      | IAutoMovieMotionHumanContactWindowGround
      | IAutoMovieMotionHumanContactWindowPropSupport;

    /** What the push must launch the body into. Bind the same object to the flight. */
    launch: ILaunch;

    /** How the support gives under the push, as a trampoline; rigid when absent. */
    give?: IGive;

    /**
     * Knee flexion at the lowest, degrees. When absent, 70, and a two-foot push
     * goes lower where its launch requires the travel.
     * @minimum 0
     * @maximum 130
     */
    depth?: number;

    /**
     * Heel rise about the ball as a foot leaves, degrees. The push's own when
     * absent.
     *
     * @exclusiveMinimum 0
     * @maximum 45
     */
    heel?: number;

    /** Whether the arms swing up with the push; they do when absent. */
    arms?: boolean;
  }

  /** How a soft support gives under a body. */
  export type IGive = ICushion | IBedSpring;

  /** A mat that takes the body's weight and keeps it. */
  export interface ICushion {
    /** The variant's tag. */
    type: "cushion";

    /**
     * Its undamped frequency under the body, hertz.
     * @exclusiveMinimum 0
     */
    frequency: number;

    /**
     * How far it can sink, metres.
     * @exclusiveMinimum 0
     */
    travel: number;
  }

  /**
   * A bed that throws the body back up: the force `K1 x + K3 x³` at deflection
   * `x` (Jaques 2008).
   */
  export interface IBedSpring {
    /** The variant's tag. */
    type: "spring";

    /**
     * `K1`, newtons per metre.
     * @exclusiveMinimum 0
     */
    linear: number;

    /**
     * `K3`, newtons per cubic metre.
     * @minimum 0
     */
    cubic: number;
  }

  /**
   * An arrival absorbed on a support (`AutoMovieMotionHumanFlight.land`).
   *
   * @template Instant The instants of the enclosing clock.
   */
  export interface ILand<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The first part touches. */
    time: Instant;

    /** Recovery ends on the selected support. */
    end: Instant;

    /**
     * What lands: both feet together, a single bearing foot, a staggered two-foot
     * arrival, or the back or chest on a mat, or the single foot a rule names.
     * `both` when absent.
     */
    feet?:
      | "both"
      | AutoMovieHumanSide
      | "leftFirst"
      | "rightFirst"
      | "back"
      | "chest"
      | IAutoMovieMotionHumanSideRule;

    /** Fixed world sole targets for the bearing feet. Defaults to the displayed footprints on the floor. */
    target?: Partial<IAutoMovieMotionHumanBase.IFootTargets>;

    /** A fixture bearing the landing instead of the world floor. */
    on?: IAutoMovieMotionHumanContactWindowPropSupport;

    /** How the fixture gives under the body; rigid when absent. */
    give?: IGive;

    /**
     * Knee flexion the landing may reach, degrees, 0 to 130; by the speed when
     * absent. A slow arrival or a short recovery stops shallower.
     * @minimum 0
     * @maximum 130
     */
    depth?: number;
  }

  /**
   * A flight without turns stated by its take-off velocity
   * (`AutoMovieMotionHumanFlight.arc` in an action's context).
   *
   * @template Instant The instants the phases name.
   */
  export interface IArc<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The take-off instant, where the body leaves its support. */
    start: Instant;

    /**
     * The instant the arc ends: a touchdown, or a hold the body catches (a
     * rim, a bar) that a hang base takes from. After `from`.
     */
    end: Instant;

    /**
     * The point that flies, read at `from`: the body's centre of mass place,
     * a hand. The root keeps its offset from it at take-off and moves with it.
     * The root itself when absent.
     */
    takeoff?: IAutoMovieMotionFrameTarget;

    /**
     * The take-off velocity, world metres per second, +Y up. When absent, it
     * is solved so the root flies from where the posture beneath holds it at
     * `from` to where it holds it at `to`. So the arc meets a hang on a rim or
     * a landing stance without a jump.
     */
    velocity?: IAutoMovieVector3;

    /**
     * Gravity's acceleration, metres per second squared, not negative:
     * standard gravity when absent, 0 for a coast in water or on a wire.
     *
     * @minimum 0
     */
    gravity?: number;

    /**
     * The surface the arc lands on at `to`. The flying point must then be
     * within a centimetre of its height, or the arc is refused with `reach`
     * (axis `land`): adjust `velocity` or `to`. The part emits `land` at
     * `to`. None when absent, as for an arc caught by the hands.
     */
    land?: IAutoMovieMotionFrameTarget;
  }

  /**
   * A turning flight stated by its take-off velocity, as
   * `AutoMovieMotionHumanFlight.rotate` takes it in an action's context.
   */
  export interface IMeasureRotate {
    /**
     * Turns, positive to tip the head forward. For a transverse body
     * landing, `hipFirst` fits a backward turn of up to a quarter turn
     * so the pelvis reaches the ground before any other part.
     */
    somersaults: number | "hipFirst";

    /** Twists, turns; positive turns to the left. 0 when absent. */
    twists?: number;

    /** The axis somersaulted about: side to side, or front to back. */
    axis?: "transverse" | "sagittal";

    /** The shape held between opening and closing. */
    shape: Shape;

    /** The centre of mass's velocity at take-off, world metres per second. */
    velocity: IAutoMovieVector3;

    /** Where the body lands; the take-off's own level when absent. */
    land?: IAutoMovieMotionFrameTarget;

    /**
     * The landing height datum. `feet` uses the soles. `body` uses the
     * lowest posed exterior for an arrival on a mat, where `landOnMat`
     * identifies the part that actually hits the face. `feet` when absent.
     */
    landing?: "feet" | "body";

    /**
     * Use the landing frame's height with the ballistic horizontal travel.
     * A following support law can then admit the extent of a named surface.
     * The default `frame` also checks horizontal arrival at the frame origin.
     */
    landingPlacement?: "frame" | "height";

    /**
     * When the feet leave, seconds from the action's start: the flight leaves
     * from the displayed posture of the parts beneath at that second, as
     * `rotate` reads it at its `start`, such as a take-off's release. Action
     * second zero when absent.
     */
    release?: number;
  }

  /** A long fall, as `AutoMovieMotionHumanFlight.measureFall` takes it. */
  export interface IMeasureFall {
    /** The exit velocity, world metres per second; at rest when absent. */
    velocity?: IAutoMovieVector3;

    /** Frontal drag area `Cd A` of the falling shape, m². */
    drag: number;

    /** The canopy; none when absent. */
    canopy?: ICanopy;

    /** Where the body lands; the ground below the exit when absent. */
    land?: IAutoMovieMotionFrameTarget;
  }

  /** `measureFall`'s result. */
  export type IFallMeasure = IAutoMovieResult<IAutoMovieMotionHumanFlightFallen, IAutoMovieMotionError, null>;

  /** The measured path and its placement on the prepared exit clock. */
  export interface IPreparedFall {
    /** Opening, landing and speed from the prepared exit. */
    readonly measure: Readonly<IAutoMovieMotionHumanFlightFallen>;

    /** Seconds between full canopy inflation and landing, zero without a canopy. */
    readonly inflatedDuration: number;

    /** Lay out the fall from its prepared exit and add the window's posture keys. */
    place<Instant extends string>(
      window: IFallWindow<Instant>,
    ): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, IAutoMovieMotionHumanPreparedPart | null>;
  }

  /**
   * The cues and posture keys for placing a prepared fall.
   *
   * @template Instant The instants the phases name.
   */
  export interface IFallWindow<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The canopy starts to inflate; required when the fall has a canopy. */
    open?: Instant;

    /** The feet touch. */
    end: Instant;

    /** Whole-body postures over the fall; the entry's when absent. */
    keys?: readonly IAutoMovieMotionHumanBase.ISupportKey<Instant>[];
  }
}
