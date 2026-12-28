import type { IAutoMovieStagingNumber } from "./IAutoMovieStagingNumber";

/**
 * A time or a speed that belongs to a length under the weight of the staging.
 *
 * With the length `l` and the acceleration of free fall `g` it is `share` times
 * the square root of `l / g` in seconds, or of `l g` in metres per second. Bodies
 * of one shape and of different sizes move alike at equal shares. In a staging without
 * weight it has no value, and what states it is left out, with a finding.
 */
export interface IAutoMovieNumberPendulum {
  /** The variant. */
  readonly type: "pendulum";

  /** Whether it gives seconds or metres per second. */
  readonly as: "time" | "speed";

  /** The length, metres. */
  readonly length: IAutoMovieStagingNumber;

  /** The dimensionless factor. */
  readonly share: IAutoMovieStagingNumber;
}
