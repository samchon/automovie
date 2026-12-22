import type { IAmplitude } from "../pendulum/IAmplitude";

/**
 * The fall of an inverted pendulum.
 *
 * It is plain data, since the compiler keeps a planned action by its content.
 * `readTopple` reads it.
 */
export interface IPreparedTopple {
  /** The pendulum's length, metres. */
  readonly height: number;

  /** Seconds until it lies level. */
  readonly seconds: number;

  /** Its turn from the vertical at the start, radians. */
  readonly angle: number;

  /** The rate of the elliptic argument, per second, and the complementary modulus with its amplitude. */
  readonly pace: number;
  readonly share: number;
  readonly amplitude: IAmplitude;

  /** Seconds since the same pendulum passed the top. */
  readonly passed: number;
}
