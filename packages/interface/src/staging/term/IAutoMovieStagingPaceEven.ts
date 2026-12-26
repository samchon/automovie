import type { IAutoMovieStagingNumber } from "../number/IAutoMovieStagingNumber";

/** One constant speed, with a ramp at each end. */
export interface IAutoMovieStagingPaceEven {
  /** The variant. */
  readonly type: "even";

  /**
   * Seconds of the ramp from the state that is there, and of the one to rest.
   * A ramp of 0 is only met when both speeds already agree.
   *
   * @minimum 0
   */
  readonly ramp: IAutoMovieStagingNumber;
}
