/**
 * How one joint's value goes from one travel to another over film seconds: a
 * closed form of time, never a stepped simulation, for any entity's revolute,
 * continuous or prismatic joint.
 *
 * `minimum-jerk` is the default for a hand-driven part (Flash and Hogan 1985).
 * `trapezoid` caps rate and acceleration, and `jerk-limited` (the seven-segment
 * S-curve of elevator and machine practice) also caps jerk. `damped` closes a
 * door on its closer, critically damped at `frequency` Hz. `pendulum` swings a
 * hung body from a release at rest under gravity, exact at any amplitude below
 * the inverted balance, by the Jacobi elliptic functions evaluated through the
 * arithmetic-geometric mean. `braked` launches a run at a speed and brakes it
 * evenly to rest, as a gun recoils.
 *
 * Values are in the joint's unit (degrees for a revolute or continuous joint,
 * metres for a prismatic one) and seconds are film seconds. Before its start a
 * profile holds its first value at rest. The engine's
 * `AutoMovieEngineMotionProfile.prepare` admits a profile and plans it.
 */
export type IAutoMovieMotionProfile =
  | IAutoMovieMotionProfile.IMinimumJerk
  | IAutoMovieMotionProfile.ITrapezoid
  | IAutoMovieMotionProfile.IJerkLimited
  | IAutoMovieMotionProfile.IDamped
  | IAutoMovieMotionProfile.IPendulum
  | IAutoMovieMotionProfile.IBraked;
export namespace IAutoMovieMotionProfile {
  /**
   * A rest-to-rest move over a stated window on the minimum-jerk quintic `from
   *
   * - (to - from)(10 u^3 - 15 u^4 + 6 u^5)`, `u` the share of the window elapsed
   *   (Flash and Hogan, J. Neurosci. 5(7):1688-1703, 1985).
   */
  export interface IMinimumJerk {
    /** The discriminator. */
    type: "minimum-jerk";

    /** The value at and before `start`, in the joint's unit. */
    from: number;

    /** The value at and after `end`, in the joint's unit. */
    to: number;

    /** The film second the move begins. */
    start: number;

    /** The film second the move ends, later than `start`. */
    end: number;
  }

  /**
   * A rest-to-rest move as fast as a rate cap and an acceleration cap allow: a
   * constant acceleration up to the cap, a hold, and a constant braking onto
   * `to`, or a triangle that peaks below the cap on a short move. Its end
   * follows from the distance and the caps.
   */
  export interface ITrapezoid {
    /** The discriminator. */
    type: "trapezoid";

    /** The value at and before `start`, in the joint's unit. */
    from: number;

    /** The value at and after the end, in the joint's unit. */
    to: number;

    /** The film second the move begins. */
    start: number;

    /** The greatest rate, the joint's unit per second, positive. */
    rate: number;

    /**
     * The greatest acceleration and braking, the joint's unit per second
     * squared, positive.
     */
    acceleration: number;
  }

  /**
   * A rest-to-rest move under rate, acceleration and jerk caps: the
   * seven-segment double-S profile (Biagiotti and Melchiorri, Trajectory
   * Planning for Automatic Machines and Robots, Springer 2008, section 3.4),
   * the S-curve an elevator car drives between floors. Its acceleration is
   * continuous; its end follows from the distance and the caps.
   */
  export interface IJerkLimited {
    /** The discriminator. */
    type: "jerk-limited";

    /** The value at and before `start`, in the joint's unit. */
    from: number;

    /** The value at and after the end, in the joint's unit. */
    to: number;

    /** The film second the move begins. */
    start: number;

    /** The greatest rate, the joint's unit per second, positive. */
    rate: number;

    /**
     * The greatest acceleration and braking, the joint's unit per second
     * squared, positive.
     */
    acceleration: number;

    /** The greatest jerk, the joint's unit per second cubed, positive. */
    jerk: number;
  }

  /**
   * A release onto a critically damped closer: `to + (from - to)(1 + ω τ) e^(-ω
   * τ)` with `ω = 2 π frequency` and `τ` the seconds since `start`. It leaves
   * `from` at rest and approaches `to` without overshoot, never reaching it
   * exactly, so its plan ends at infinity.
   */
  export interface IDamped {
    /** The discriminator. */
    type: "damped";

    /** The value at and before `start`, in the joint's unit. */
    from: number;

    /** The value approached, in the joint's unit. */
    to: number;

    /** The film second the closer is released. */
    start: number;

    /** The closer's natural frequency, hertz, positive. */
    frequency: number;
  }

  /**
   * A body hung on a revolute joint, released at rest and left to swing as a
   * rigid pendulum under standard gravity, `I θ'' = -m g A sin θ`, with `θ` the
   * turn from `pendulum.rest`. It swings without loss, so its plan ends at
   * infinity. The release must lie strictly within 180 degrees of rest, the
   * single libration well about the hanging balance.
   */
  export interface IPendulum {
    /** The discriminator. */
    type: "pendulum";

    /** The joint's value at release, degrees. */
    release: number;

    /** The film second of release. */
    start: number;

    /** The swinging body's figures. */
    pendulum: IAutoMovieMotionProfile.IBody;
  }

  /**
   * A run launched at a speed and braked evenly to rest, such as a gun's recoil
   * after its shot: `from + (to - from) u (2 - u)` with `u` the share of its `2
   * |to - from| / rate` seconds elapsed, so it leaves `from` at `rate` toward
   * `to` and stops there.
   */
  export interface IBraked {
    /** The discriminator. */
    type: "braked";

    /** The value at and before `start`, in the joint's unit. */
    from: number;

    /** The value it comes to rest at, in the joint's unit. */
    to: number;

    /** The film second it is launched. */
    start: number;

    /** The launch speed, the joint's unit per second, positive. */
    rate: number;
  }

  /** A body hung on a hinge, as the pendulum equation reads it. */
  export interface IBody {
    /** The moment of inertia about the hinge's axis, kg m squared, positive. */
    moment: number;

    /** The swinging mass, kilograms, positive. */
    mass: number;

    /**
     * The centre of mass's distance from the hinge's axis, projected square to
     * the axis and to the horizontal, metres, positive: the lever gravity turns
     * it by.
     */
    arm: number;

    /**
     * The joint's value at which the body hangs at rest, its centre of mass
     * lowest, degrees.
     */
    rest: number;
  }

  /** A profile's value and its time derivatives at one film second. */
  export interface IState {
    /** The value, in the joint's unit. */
    value: number;

    /** Its rate, the joint's unit per second. */
    rate: number;

    /** Its acceleration, the joint's unit per second squared. */
    acceleration: number;
  }

  /**
   * A profile admitted and planned once, sampled as a pure function of film
   * seconds.
   */
  export interface IPlan {
    /** The profile planned. */
    profile: IAutoMovieMotionProfile;

    /** The film second the motion begins. */
    start: number;

    /**
     * The film second the value comes to rest at its last value; infinity for a
     * `damped` or `pendulum` profile, which never settles exactly.
     */
    end: number;

    /**
     * The state at a film second: the first value at rest before `start`, the
     * last at rest after `end`.
     */
    at(seconds: number): IAutoMovieMotionProfile.IState;
  }
}
