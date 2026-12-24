import type { IAutoMovieMotionInterval } from "../../motion/schedule/IAutoMovieMotionInterval";

/**
 * The movement of the common mass of bodies that move together over one phase.
 *
 * Each number is `k0 + k1 u + k2 u^2 + k3 u^3 + k4 exp(w u) + k5 exp(-w u)`,
 * where `u` is the seconds since the begin of `interval` and `w` is `rate`. A phase
 * may have several of these records after each other. Free
 * flight and height use the powers alone. A mass over a contact uses the
 * exponentials.
 */
export interface IAutoMovieResolvedMass {
  /** Numbers of the bodies whose masses move together. */
  readonly bodies: Int32Array;

  /** Number of the phase. */
  readonly phase: number;

  /** Seconds. */
  readonly interval: IAutoMovieMotionInterval;

  /** Their mass with everything they carry, kilograms. */
  readonly mass: number;

  /** The exponent, per second, 0 when no exponential is used. */
  readonly rate: number;

  /** Six numbers for each of x, y and z of the centre of mass, metres. */
  readonly centre: Float64Array;

  /**
   * Six numbers for each of x, y and z of the angular momentum about the centre
   * of mass, kg m squared per second. `null` when nothing decides it.
   */
  readonly turning: Float64Array | null;

  /** Force and moment of each relation that bears them. */
  readonly loads: readonly IAutoMovieResolvedMass.ILoad[];
}
export namespace IAutoMovieResolvedMass {
  /** What one relation bears during the phase. */
  export interface ILoad {
    /** Number of the statement. */
    readonly relation: number;

    /** Six numbers for each of x, y and z of the force in world axes, newtons. */
    readonly force: Float64Array;

    /**
     * Six numbers for each of x, y and z of the point where it presses, metres
     * in the world.
     */
    readonly point: Float64Array;

    /**
     * Six numbers for each of x, y and z of the moment about that point in world
     * axes, newton metres. `null` when the relation only presses.
     */
    readonly moment: Float64Array | null;
  }
}
