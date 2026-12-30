import type { IAutoMovieStagingValue } from "../IAutoMovieStagingValue";
import type { IAutoMovieStagingNumber } from "../number/IAutoMovieStagingNumber";

/** One coordinate moving at a signed constant rate between optional ramps. */
export interface IAutoMovieStagingRun extends Pick<IAutoMovieStagingValue, "of" | "axis"> {
  /**
   * Id of the generated keyed wish in this group. The run uses the shared
   * names formed by appending `.from`, `.to`, `.duration`, `.ramp`, `.rise`,
   * `.rate` and `.advance` to this id.
   */
  readonly id: string;
  /** Body that owns the coordinate. */
  readonly body: string;
  /** Local id of the starting instant in this group. */
  readonly begin: string;
  /** Local id of the generated end instant in this group. */
  readonly end: string;
  /** Starting value in the coordinate's unit, unwrapped for angles. */
  readonly from: IAutoMovieStagingNumber;
  /** Final value in the same unit. */
  readonly to: IAutoMovieStagingNumber;
  /**
   * Elapsed seconds, including both ramps.
   *
   * @exclusiveMinimum 0
   */
  readonly duration: IAutoMovieStagingNumber;
  /** Equal linear changes in rate from and to rest. Absent, a constant rate throughout. */
  readonly ramp?: IAutoMovieStagingRun.IRamp;
}

export namespace IAutoMovieStagingRun {
  /** The shorter of the requested time and the stated share of the duration. */
  export interface IRamp {
    /**
     * Seconds for each change in rate.
     *
     * @exclusiveMinimum 0
     */
    readonly seconds: IAutoMovieStagingNumber;
    /**
     * Maximum fraction of the duration per change.
     *
     * @exclusiveMinimum 0
     * @exclusiveMaximum 0.5
     */
    readonly share: number;
  }
}
