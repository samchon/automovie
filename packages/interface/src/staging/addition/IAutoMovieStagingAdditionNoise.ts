import type { IAutoMovieStagingNumber } from "../number/IAutoMovieStagingNumber";

/**
 * Smooth noise between -1 and 1, a function of the seed and the time alone.
 */
export interface IAutoMovieStagingAdditionNoise {
  /** The variant. */
  readonly type: "noise";

  /**
   * Seed.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly seed: number;

  /**
   * Hertz of its slowest part.
   *
   * @exclusiveMinimum 0
   */
  readonly frequency: IAutoMovieStagingNumber;

  /**
   * Number of parts, each twice as fast and half as large as the one before.
   *
   * @minimum 1
   * @multipleOf 1
   */
  readonly parts: number;
}
