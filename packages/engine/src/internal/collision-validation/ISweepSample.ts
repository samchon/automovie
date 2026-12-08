import type { IBoundedPoint } from "./IBoundedPoint";

/**
 * The two endpoint pairs at one sample of the uninterrupted affine law.
 */
export interface ISweepSample {
  /**
   * Normalized parameter in the originally supplied interval.
   */
  at: number;
  /**
   * First capsule's axis endpoints.
   */
  first: readonly [IBoundedPoint, IBoundedPoint];
  /**
   * Second capsule's axis endpoints.
   */
  second: readonly [IBoundedPoint, IBoundedPoint];
}
