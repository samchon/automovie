import type { IAutoMovieResolveContactEvents } from "../geometry/IAutoMovieResolveContactEvents";
import type { AutoMovieHumanSide } from "../human/AutoMovieHumanSide";
import type { IAutoMovieMotionHumanFlightVelocity } from "./IAutoMovieMotionHumanFlightVelocity";
import type { IAutoMovieMotionHumanFlightTethered } from "./IAutoMovieMotionHumanFlightTethered";
import type { IAutoMovieMotionHumanFlightRotated } from "./IAutoMovieMotionHumanFlightRotated";
import type { IAutoMovieMotionHumanFlightLeapt } from "./IAutoMovieMotionHumanFlightLeapt";
import type { IAutoMovieMotionHumanFlightImpulse } from "./IAutoMovieMotionHumanFlightImpulse";
import type { IAutoMovieMotionHumanFlightFallen } from "./IAutoMovieMotionHumanFlightFallen";
import type { IAutoMovieMotionHumanMeasureFailure } from "./IAutoMovieMotionHumanMeasureFailure";
import type { IAutoMovieMotionHumanBase } from "./IAutoMovieMotionHumanBase";
import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { IAutoMovieHumanPostureRotation } from "./IAutoMovieHumanPostureRotation";
import type { IAutoMovieMotionFrameTarget } from "./IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionFrameTargetSite } from "./IAutoMovieMotionFrameTargetSite";
import type { IAutoMovieMotionHumanFlightMomentum } from "./IAutoMovieMotionHumanFlightMomentum";
import type { IAutoMovieMotionHumanFlightTurns } from "./IAutoMovieMotionHumanFlightTurns";
import type { IAutoMovieMotionHumanPhases } from "./IAutoMovieMotionHumanPhases";
import type { IAutoMovieMotionEvent } from "./IAutoMovieMotionEvent";
import type { IAutoMovieMotionHumanContactWindow } from "./IAutoMovieMotionHumanContactWindow";
import type { IAutoMovieMotionHumanContactWindowGround } from "./IAutoMovieMotionHumanContactWindowGround";
import type { IAutoMovieMotionHumanContactWindowPropSupport } from "./IAutoMovieMotionHumanContactWindowPropSupport";
import type { IAutoMovieMotionHumanPosture } from "./IAutoMovieMotionHumanPosture";

/**
 * A performer's airborne interval expressed as shares of the action's duration,
 * with its angular-momentum or requested-turn specification. Performance flight
 * planning resolves the declared rotation independently of evaluation order.
 */
export interface IAutoMovieMotionHumanFlight {
  /** Take-off, a share of the action's duration. */
  start: number;

  /** Touchdown, a share of the action's duration, after `from`. */
  end: number;

  /**
   * The whole-body angular momentum about the centre of mass: given, world kg
   * m²/s, or solved from the turns the flight must make
   * (`AutoMovieEngineMotionAirborneTakeoff`).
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
  /** A supported hands-first flight through its first descending water entry. */
  export interface IWaterEntry {
    /** A level launch support, read at action second zero and fixed to release. */
    support:
      | IAutoMovieMotionHumanContactWindowGround
      | IAutoMovieMotionHumanContactWindowPropSupport;

    /** The horizontal water plane's world height, metres. */
    water: number;

    /** When the feet leave the support, seconds from the action's start. */
    release: number;

    /** The direct joint posture at release, in world space. */
    takeoff: IAutoMovieMotionHumanPosture;

    /** The hands-first direct joint posture to place at entry. */
    shape: IAutoMovieMotionHumanPosture;

    /** The hips' world velocity at release, metres per second. */
    velocity: IAutoMovieVector3;

    /** Downward acceleration, m/s², positive. Defaults to standard gravity. */
    gravity?: number;
  }

  /** The flight prepared by `AutoMovieMotionHumanFlight.prepareWaterEntry`. */
  export interface IWaterEntryPrepared {
    /** Water entry in seconds from action start. */
    time: number;

    /** Closed interval at the analytic wrist crossing, in seconds from action start. */
    bracket: IAutoMovieResolveContactEvents.IContinuousBracket;

    /** The posture placed at the crossing. */
    posture: IAutoMovieMotionHumanPosture;

    /** The first wrist on the plane. Ties select the left wrist. */
    hand: "leftHand" | "rightHand";

    /** The leading wrist's crossing point in world metres. */
    point: IAutoMovieVector3;

    /** The hips' position at the crossing in world metres. */
    hips: IAutoMovieVector3;

    /** The world velocity at entry, metres per second. */
    velocity: IAutoMovieVector3;

    /** The `waterEntry` event relative to the duration `time`. */
    event: IAutoMovieMotionEvent;

    /** Foot plants through release, as shares of `time`. */
    contacts: readonly IAutoMovieMotionHumanContactWindow[];

    /** The world position of the hips, from release through entry. */
    hipsAt(time: number): IAutoMovieVector3;
  }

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
     * Verify the actual rigid rotation received from the flight pass.
     *
     * @param rotation The rotation the flight hands back.
     */
    check(rotation: IAutoMovieHumanPostureRotation): void;
  }

  /**
   * The ballistic flight asked of `AutoMovieMotionHumanFlight.solve`: from
   * one point to another, under standard gravity, with either the apex or the
   * flight time stated (exactly one of the two).
   */
  export interface ISolve {
    /**
     * Where the flight leaves: the point that flies (the body's centre of
     * mass, a hand), read at the action's start.
     */
    start: IAutoMovieMotionFrameTarget;

    /**
     * Where the flight arrives, read at the action's start: a landing
     * surface's point, a rim the hands reach.
     */
    end: IAutoMovieMotionFrameTarget;

    /**
     * The highest point's height above `from`, metres; positive, and at least
     * the rise to `to`. Absent when `seconds` is given.
     */
    apex?: number;

    /**
     * The flight's seconds from `from` to `to`; positive. Absent when `apex`
     * is given.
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
   * A ballistic arc of the body (`AutoMovieMotionHumanFlight.arc`). From
   * `from` to `to`, the root rides the parabola of the flying point from the
   * take-off velocity.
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
     * The whole-body angular momentum the flight carries, given or solved
     * from its turns. With it, the body turns about its centre of mass. One
     * arc of an act at most states it. The body keeps its attitude when absent.
     *
     * @todo Delete: `AutoMovieMotionHumanFlight.rotate` flies a turning body.
     */
    momentum?:
      | IAutoMovieMotionHumanFlightMomentum
      | IAutoMovieMotionHumanFlightTurns;

    /**
     * Gravity's acceleration, metres per second squared, not negative:
     * standard gravity when absent, 0 for a coast in water or on a wire.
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
     */
    keep: number;

    /**
     * The metres of apex height the legs add at each contact; positive. The
     * first flight, from a standing push, rises this high.
     */
    push: number;

    /**
     * The highest apex, metres above the bed at rest; positive, at most
     * `push / (1 - keep)`. The apexes build up to it and then hold.
     */
    apex: number;

    /** The flights, a whole number of at least 1. */
    count: number;
  }

  /**
   * A trampoline bed's spring: the force `K1 x + K3 x³` at deflection `x`
   * (Jaques 2008).
   */
  export interface IStiffness {
    /** `K1`, newtons per metre; positive. */
    linear: number;

    /** `K3`, newtons per cubic metre; not negative. */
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

  /**
   * The pendulum of a rope swing, as `AutoMovieMotionHumanFlight.swung` sizes
   * it and `AutoMovieMotionHumanFlight.swing` performs it.
   */
  export interface IPendulum {
    /** The rope's anchor, its pivot. Read at the action's start. */
    anchor: IAutoMovieMotionFrameTarget;

    /**
     * Where the body lands after letting go: origin on the landing surface,
     * +Y up. Read at the action's start.
     */
    landing: IAutoMovieMotionFrameTarget;
  }

  /**
   * A rope swing's timing from `AutoMovieMotionHumanFlight.swung`: seconds
   * from the take-off.
   */
  export interface ISwung {
    /** The second the hands let go of the rope. */
    release: number;

    /** The second the feet touch the landing. */
    touchdown: number;

    /** The swing's seconds, from the take-off to standing on the landing. */
    duration: number;
  }

  /**
   * A rope swing performed by `AutoMovieMotionHumanFlight.swing`.
   *
   * @template Instant The instants the phases name.
   */
  export interface ISwing<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends IPendulum {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The take-off instant, the feet leaving the ground. */
    start: Instant;

    /** The instant the hands let go; `swung`'s `release` after `from`. */
    release: Instant;

    /** The instant the body stands settled on the landing. */
    end: Instant;

    /** The rope's line the hands hold, a prop's site. */
    rope: IAutoMovieMotionFrameTargetSite;
  }

  /**
   * A fall arrested by a wire or a line, performed by
   * `AutoMovieMotionHumanFlight.arrest`.
   *
   * @template Instant The instants the phases name.
   */
  export interface IArrest<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The instant the body starts to fall. */
    start: Instant;

    /** The instant the lowered body stands on the floor. */
    end: Instant;

    /** How far the body falls free before the line takes it, metres; positive. */
    drop: number;

    /**
     * The root's height above the floor where the line holds the body still,
     * metres; not negative.
     */
    stop: number;

    /**
     * The hardest braking the line may apply, metres per second squared;
     * twice standard gravity (19.6) when absent.
     */
    deceleration?: number;

    /** How long the body hangs still at the stop, seconds; 0.4 when absent. */
    hold?: number;
  }

  /**
   * A push off the ground into the air (`AutoMovieMotionHumanFlight.takeoff`).
   *
   * @template Instant The instants the phases name.
   */
  export interface ITakeoff<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The body starts down into its crouch or its last step. */
    start: Instant;

    /** The last foot leaves. */
    time: Instant;

    /** The feet that push. */
    feet: "both" | AutoMovieHumanSide;

    /** The velocity at `at`, world metres per second, as `solve` gives it. */
    velocity: IAutoMovieVector3;

    /** Knee flexion at the deepest, degrees, 0 to 130; 70 when absent. */
    depth?: number;

    /** Whether the arms swing up with the push; they do when absent. */
    arms?: boolean;
  }

  /**
   * A landing absorbed into a stand (`AutoMovieMotionHumanFlight.land`).
   *
   * @template Instant The instants the phases name.
   */
  export interface ILand<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The first foot touches. */
    time: Instant;

    /** The body stands. */
    end: Instant;

    /** The feet that land, the first one first. */
    feet: "both" | "leftFirst" | "rightFirst";

    /** Where each foot lands; under the flight's end when absent. */
    target?: IAutoMovieMotionHumanBase.IFootTargets;

    /** Knee flexion at the deepest, degrees, 0 to 130; by the speed when absent. */
    depth?: number;
  }

  /** A flight's body shape: straight, tucked, piked, straddled or arched. */
  export type Shape = "straight" | "tuck" | "pike" | "straddle" | "arch";

  /** A turning flight, as `AutoMovieMotionHumanFlight.measureRotate` takes it. */
  export interface IMeasureRotate {
    /** Somersaults, turns; positive tips the head forward. */
    somersaults: number;

    /** Twists, turns; positive turns to the left. 0 when absent. */
    twists?: number;

    /** The axis somersaulted about: side to side, or front to back. */
    axis?: "transverse" | "sagittal";

    /** The shape held between opening and closing. */
    shape: Shape;

    /** The centre of mass's velocity at take-off, world metres per second. */
    velocity: IAutoMovieVector3;

    /** Where the feet land; the take-off's own level when absent. */
    land?: IAutoMovieMotionFrameTarget;
  }

  /** `measureRotate`'s result. */
  export type IRotateMeasure =
    | IAutoMovieMotionHumanFlightRotated
    | IAutoMovieMotionHumanMeasureFailure;

  /**
   * A somersaulting and twisting flight (`AutoMovieMotionHumanFlight.rotate`).
   *
   * @template Instant The instants the phases name.
   */
  export interface IRotate<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends IMeasureRotate {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The feet or hands leave. */
    start: Instant;

    /** The shape is reached; a fifth of the flight in when absent. */
    closed?: Instant;

    /** The body opens for the landing; a fifth before `to` when absent. */
    open?: Instant;

    /** The feet or hands touch. */
    end: Instant;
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

  /** A parachute. */
  export interface ICanopy {
    /** Metres above the landing at which it opens, positive. */
    height: number;

    /** Inflated drag area `Cd A`, m², positive. */
    drag: number;

    /** Seconds to inflate, positive. */
    inflation: number;
  }

  /** `measureFall`'s result. */
  export type IFallMeasure =
    | IAutoMovieMotionHumanFlightFallen
    | IAutoMovieMotionHumanMeasureFailure;

  /**
   * A long fall with drag, and a canopy's descent
   * (`AutoMovieMotionHumanFlight.fall`).
   *
   * @template Instant The instants the phases name.
   */
  export interface IFall<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends IMeasureFall {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The body leaves its support. */
    start: Instant;

    /** The canopy starts to inflate; required with `canopy`. */
    open?: Instant;

    /** The feet touch. */
    end: Instant;

    /** Whole-body postures over the fall; the entry's when absent. */
    keys?: readonly IAutoMovieMotionHumanBase.ISupportKey<Instant>[];
  }

  /** What launches a struck or thrown body. */
  export type ILaunch =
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
    launch: ILaunch;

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
  export type ILeapMeasure =
    | IAutoMovieMotionHumanFlightLeapt
    | IAutoMovieMotionHumanMeasureFailure;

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

    /** The cord's unstretched length, metres, positive. */
    length: number;

    /** The cord's stiffness, newtons per metre, positive. */
    stiffness: number;

    /** The cord's damping ratio, 0 to 1; 0.1 when absent. */
    damping?: number;
  }

  /** `measureTether`'s result. */
  export type ITetherMeasure =
    | IAutoMovieMotionHumanFlightTethered
    | IAutoMovieMotionHumanMeasureFailure;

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
}
