import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { AutoMovieHumanForceSite } from "./AutoMovieHumanForceSite";

/**
 * The mechanics of a force exchanged through grips: a pull that draws a partner
 * off balance (kuzushi), the counter-lean that resists it, and a throw's
 * rotation about the thrower's fulcrum.
 *
 * - **Off-balancing.** The partner is a linear inverted pendulum of its own mass
 *   `M` and length `l`
 *   (`AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassPendulum`), with
 *   eigenfrequency `ω = sqrt(g / l)` (Hof, Gazendam and Sinke 2005). A constant
 *   horizontal pull `F` at rest gives `x'' = ω² x + F / M`, so the centre moves
 *   `x(t) = (F / M ω²)(cosh ωt - 1)` along the pull and its extrapolated centre
 *   `x + x' / ω` is `(F / M ω²)(e^{ωt} - 1)`. It leaves the base where the base
 *   ends along the pull, `e` from the centre, at `T = ln(1 + e M ω² / F) / ω`;
 *   the pull that breaks the base at a declared `T` is `F = e M ω² / (e^{ωT} -
 *   1)`.
 * - **Resistance.** A partner who resists keeps its centre over the base by
 *   leaning against the pull until the moments about the base balance: the pull
 *   at grip height `h` against the weight shifts the centre of pressure `F h /
 *   (M g)` toward the pull (static moment balance, the form of
 *   `HumanLoad.lean`), and the resistance holds while that shift stays within
 *   the base's extent along the pull.
 * - **Throw.** Once the base is broken the thrower's fulcrum carries the partner,
 *   who turns about it as a rigid body: `I φ'' = M g r sin φ + τ`, with `φ` the
 *   angle of the centre from the vertical through the fulcrum, `r` its
 *   distance, `I = I_c + M r²` (parallel axes) and `τ` the pull's moment about
 *   the fulcrum while the pull lasts: a horizontal pull `F` at a grip `h` above
 *   the fulcrum turns the body by `F h`. It starts from the momentum the pull
 *   left, `φ'(0) = v_t / r`, the centre's speed across the fulcrum line, and is
 *   released where the centre comes level with the fulcrum on its far side, `φ
 *   = π / 2`. A swing whose rate falls to zero before the vertical cannot carry
 *   the partner over, so the throw is not produced.
 *
 * The phases' timing (kuzushi, tsukuri, kake) is not taken from a study of
 * seoi-nage: the instants are the mechanics' own, from the forces and the
 * bodies. `AutoMovieMotionHumanForceExchange` computes every form here.
 */
export namespace IAutoMovieMotionHumanForceExchange {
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
   * the support points (`AutoMovieMotionHumanForceExchange.edge`).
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
   * rest (`AutoMovieMotionHumanForceExchange.pendulum`).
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
   * (`AutoMovieMotionHumanForceExchange.drawn`).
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
   * (`AutoMovieMotionHumanForceExchange.breaking`).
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
   * (`AutoMovieMotionHumanForceExchange.broken`).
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
   * (`AutoMovieMotionHumanForceExchange.resisted`).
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
   * (`AutoMovieMotionHumanForceExchange.swing`).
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
   * (`AutoMovieMotionHumanForceExchange.sustained`).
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
