import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { IAutoMovieHumanPostureRotation } from "./IAutoMovieHumanPostureRotation";
import type { IAutoMovieMotionFrameTarget } from "./IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionHumanFlightMomentum } from "./IAutoMovieMotionHumanFlightMomentum";
import type { IAutoMovieMotionHumanFlightTurns } from "./IAutoMovieMotionHumanFlightTurns";
import type { IAutoMovieMotionHumanPhases } from "./IAutoMovieMotionHumanPhases";

/**
 * A performer's airborne interval expressed as shares of the action's duration,
 * with its angular-momentum or requested-turn specification. Performance flight
 * planning resolves the declared rotation independently of evaluation order.
 */
export interface IAutoMovieMotionHumanFlight {
  /** Take-off, a share of the action's duration. */
  from: number;

  /** Touchdown, a share of the action's duration, after `from`. */
  to: number;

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
    from: IAutoMovieMotionFrameTarget;

    /**
     * Where the flight arrives, read at the action's start: a landing
     * surface's point, a rim the hands reach.
     */
    to: IAutoMovieMotionFrameTarget;

    /**
     * The highest point's height above `from`, metres; positive, and at least
     * the rise to `to`. Absent when `seconds` is given.
     */
    apex?: number;

    /**
     * The flight's seconds from `from` to `to`; positive. Absent when `apex`
     * is given.
     */
    seconds?: number;
  }

  /** A ballistic flight solved in closed form. */
  export interface ISolved {
    /** The take-off velocity, world metres per second, +Y up. */
    velocity: IAutoMovieVector3;

    /** The flight's seconds from `from` to `to`. */
    seconds: number;
  }

  /**
   * A ballistic arc of the body planned by `AutoMovieMotionHumanFlight.arc`:
   * the root rides the parabola of the point that flies from the take-off
   * velocity, over the window from `from` to `to`.
   *
   * @template Instant The instants the phases name.
   */
  export interface IArc<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The take-off instant, where the body leaves its support. */
    from: Instant;

    /**
     * The instant the arc ends: a touchdown, or a hold the body catches (a
     * rim, a bar) that a hang base takes from. After `from`.
     */
    to: Instant;

    /**
     * The point that flies, read at `from`: the body's centre of mass place,
     * a hand. The root keeps its offset from it at take-off and moves with it.
     * The root itself when absent.
     */
    takeoff?: IAutoMovieMotionFrameTarget;

    /**
     * The take-off velocity, world metres per second, +Y up. When absent, it
     * is solved so the root flies from where the posture before the arc holds
     * it at `from` to where that posture holds it at `to`: a hang base's
     * stance on a rim, a landing stance on the floor, so the arc meets the
     * base without a jump.
     */
    velocity?: IAutoMovieVector3;

    /**
     * The whole-body angular momentum the flight carries, given or solved
     * from its turns. With it, the part carries the plan's `flight`, and the
     * performance turns the body about its centre of mass; one arc of an act
     * at most states it. The body keeps its attitude when absent.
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
     * The surface the arc lands on at `to`: the flying point must be within
     * a centimetre of its height then, and the part emits a `land` event at
     * `to`. None when absent, as for an arc caught by the hands.
     */
    land?: IAutoMovieMotionFrameTarget;
  }
}
