import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { AutoMovieHumanForceSite } from "./AutoMovieHumanForceSite";
import type { IAutoMovieMotionHumanImpulse } from "./IAutoMovieMotionHumanImpulse";
import type { IAutoMovieMotionHumanSustainedForce } from "./IAutoMovieMotionHumanSustainedForce";

/**
 * A force input acting on a performer: an instantaneous impulse or a sustained
 * force over film time. The discriminated records preserve their different
 * physical units and clocks.
 */
export type IAutoMovieMotionHumanForce =
  | IAutoMovieMotionHumanImpulse
  | IAutoMovieMotionHumanSustainedForce;

/**
 * Operation-local contracts supporting IAutoMovieMotionHumanForce, and the
 * props of AutoMovieMotionHumanForce, the force exchanged through grips: the
 * pull that draws a partner off balance (kuzushi), the counter-lean that
 * resists it, and a throw's rotation about the thrower's fulcrum.
 */
export namespace IAutoMovieMotionHumanForce {
  /**
   * A force as authored, whose site and sustained value may still use their
   * untagged forms; preparation tags both.
   */
  export type Input = IImpulseInput | ISustainedInput;

  /** An impulse as authored, its site in any accepted form. */
  export interface IImpulseInput extends Omit<
    IAutoMovieMotionHumanImpulse,
    "at"
  > {
    /** Where the impulse acts; an untagged site is tagged in preparation. */
    at: AutoMovieHumanForceSite.Input;
  }

  /** A sustained force as authored, its site and value in any accepted form. */
  export interface ISustainedInput extends Omit<
    IAutoMovieMotionHumanSustainedForce,
    "at" | "force"
  > {
    /** Where the force acts; an untagged site is tagged in preparation. */
    at: AutoMovieHumanForceSite.Input;

    /** The force value over film time, tagged during preparation. */
    force: IAutoMovieMotionHumanSustainedForce.ValueInput;
  }

  /** The receiver of a hit: its mass and its velocity at the struck point. */
  export interface IReceiver {
    /** Kilograms. */
    mass: number;

    /** World metres per second at the struck point. */
    velocity: IAutoMovieVector3;
  }

  /** A throw's swing about the fulcrum, read by time from the base's break. */
  export interface ISwing {
    /** Seconds from the break to the release. */
    release: number;

    /**
     * The centre's angle from the vertical through the fulcrum at a second
     * since the break, radians; held at its release value after release.
     */
    angle(seconds: number): number;

    /**
     * The angular rate at a second since the break, radians per second; held at
     * its release value after release.
     */
    rate(seconds: number): number;

    /**
     * Both readings from one trajectory evaluation, radians and radians per
     * second.
     *
     * @param seconds Seconds since the base's break.
     * @returns A fresh angle and rate record, held at release afterward.
     */
    sample?(seconds: number): ISwingSampleResult;
  }

  /** The result of `ISwing.sample`. */
  export interface ISwingSampleResult {
    /**
     * The centre's angle from the vertical through the fulcrum, radians; held
     * at its release value after release.
     */
    angle: number;

    /** The angular rate, radians per second; held at release afterward. */
    rate: number;
  }

  /**
   * A base's extent along a horizontal direction: the centre, the direction and
   * the support points (`AutoMovieMotionHumanForce.edge`).
   */
  export interface IEdgeProps {
    /** The centre, world metres; its height is ignored. */
    centre: IAutoMovieVector3;

    /** The horizontal direction, unit, world. */
    direction: IAutoMovieVector3;

    /** The support points, world metres; their heights are ignored. */
    support: readonly IAutoMovieVector3[];
  }

  /**
   * A partner as an inverted pendulum under a constant horizontal pull from
   * rest (`AutoMovieMotionHumanForce.pendulum`).
   */
  export interface IPendulumProps {
    /** Kilograms, positive. */
    mass: number;

    /** The pendulum's eigenfrequency `sqrt(g / l)`, 1/s, positive. */
    frequency: number;

    /** The pull, newtons, horizontal; zero leaves the centre at rest. */
    force: number;
  }

  /**
   * The pendulum's travel along the pull, read by time since the pull began.
   * Negative seconds read the rest state.
   */
  export interface IPendulum {
    /**
     * The centre's offset along the pull.
     *
     * @param seconds Seconds since the pull began.
     * @returns Metres.
     */
    offset(seconds: number): number;

    /**
     * The centre's offset, speed and extrapolated offset.
     *
     * @param seconds Seconds since the pull began.
     * @returns A fresh state.
     */
    sample(seconds: number): IDrawnResult;
  }

  /**
   * The centre's travel along a constant pull at one second
   * (`AutoMovieMotionHumanForce.drawn`).
   */
  export interface IDrawnProps extends IPendulumProps {
    /** Seconds since the pull started; negative reads the rest state. */
    seconds: number;
  }

  /**
   * The centre's state along a constant pull: its offset, its speed and its
   * extrapolated offset.
   */
  export interface IDrawnResult {
    /** Horizontal centre displacement along the pull, metres. */
    offset: number;

    /** Horizontal centre velocity along the pull, metres per second. */
    speed: number;

    /**
     * The extrapolated centre `offset + speed / frequency` (Hof, Gazendam and
     * Sinke 2005), metres along the pull.
     */
    extrapolated: number;
  }

  /**
   * The constant horizontal pull that breaks a base at a declared instant
   * (`AutoMovieMotionHumanForce.breaking`).
   */
  export interface IBreakingProps {
    /** Kilograms, positive. */
    mass: number;

    /** The pendulum's eigenfrequency, 1/s, positive. */
    frequency: number;

    /** The base's extent along the pull, metres, positive. */
    edge: number;

    /** Seconds from the pull's start to the broken base, positive. */
    seconds: number;
  }

  /**
   * When a constant pull breaks a base, the inverse of `breaking`
   * (`AutoMovieMotionHumanForce.broken`).
   */
  export interface IBrokenProps {
    /** Kilograms, positive. */
    mass: number;

    /** The pendulum's eigenfrequency, 1/s, positive. */
    frequency: number;

    /** The base's extent along the pull, metres. */
    edge: number;

    /** Newtons; a pull of zero or less never breaks the base. */
    force: number;
  }

  /**
   * How far a resisting partner's centre of pressure moves toward a pull
   * (`AutoMovieMotionHumanForce.resisted`).
   */
  export interface IResistedProps {
    /** Kilograms, positive. */
    mass: number;

    /** Newtons, horizontal. */
    force: number;

    /** The grip's height above the floor, metres. */
    height: number;

    /** The base's extent from the centre along the pull, metres. */
    edge: number;

    /** Gravitational acceleration, m/s²; standard gravity when absent. */
    gravity?: number;
  }

  /**
   * A throw's swing about the fulcrum, from the momentum the pull left to the
   * release where the centre comes level with the fulcrum
   * (`AutoMovieMotionHumanForce.swing`).
   */
  export interface ISwingProps {
    /** Kilograms, positive. */
    mass: number;

    /** The moment of inertia about the centre on the swing's axis, kg m². */
    inertia: number;

    /** The centre's distance from the fulcrum, metres, positive. */
    radius: number;

    /** The starting angle from the vertical, radians, positive toward the throw. */
    angle: number;

    /** The starting rate, radians per second. */
    rate: number;

    /**
     * The pull's moment about the fulcrum on the swing's axis while it lasts, N
     * m; none when absent.
     */
    torque?: number;

    /** Seconds since the break the pull lasts; none when absent. */
    until?: number;

    /** Gravitational acceleration, m/s²; standard gravity when absent. */
    gravity?: number;
  }

  /**
   * A pull as the force input's sustained records
   * (`AutoMovieMotionHumanForce.sustained`).
   */
  export interface ISustainedProps {
    /** The pulled person. */
    subject: string;

    /** The grip sites on that person; no record when empty. */
    sites: readonly AutoMovieHumanForceSite.Input[];

    /** The horizontal pull direction, unit, world. */
    direction: IAutoMovieVector3;

    /** Newtons in all, spread equally over the sites. */
    force: number;

    /** Film seconds, start. */
    from: number;

    /** Film seconds, end. */
    to: number;
  }
}
