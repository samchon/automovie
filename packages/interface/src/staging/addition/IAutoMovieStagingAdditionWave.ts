import type { IAutoMovieStagingNumber } from "../number/IAutoMovieStagingNumber";
import type { IAutoMovieStagingScalar } from "../term/IAutoMovieStagingScalar";

/** A periodic wave as a sum of sines. */
export interface IAutoMovieStagingAdditionWave {
  /** The variant. */
  readonly type: "wave";

  /** Seconds of one period, which may change over time without a jump. */
  readonly period: IAutoMovieStagingScalar;

  /**
   * Share of the whole cycle by which the wave is ahead. Absent, zero.
   * The kth harmonic advances by k times this share of its own period.
   */
  readonly phase?: IAutoMovieStagingNumber;

  /**
   * The sines. Number `k` from 1 runs `k` times in a period.
   *
   * @minItems 1
   */
  readonly sines: readonly IAutoMovieStagingAdditionWave.ISine[];
}
export namespace IAutoMovieStagingAdditionWave {
  /** One sine. */
  export interface ISine {
    /** Its amplitude. */
    readonly amplitude: number;

    /** Share of its own period by which it is ahead. */
    readonly phase: number;
  }
}
