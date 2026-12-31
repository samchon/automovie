import type { IAutoMovieStagingNumber } from "../number/IAutoMovieStagingNumber";

/** A declared instant, or a fixed time after or before it. */
export interface IAutoMovieInstantNamed {
  /** The variant. */
  readonly type: "instant";

  /**
   * Id of an instant statement, found as `IAutoMovieStagingGroup` tells. A leading
   * `../` looks for it outside of the nearest scope around the reference.
   */
  readonly id: string;

  /** Seconds after it, negative for before. Absent, 0. */
  readonly offset?: IAutoMovieStagingNumber;

  /**
   * Pass of the cycle that owns the instant, from 0. A negative number counts
   * back from the last pass. Absent inside that cycle, it is the same pass.
   * Absent outside it, the reference names nothing.
   *
   * @multipleOf 1
   */
  readonly pass?: number;

  /**
   * Passes by which the instant is later than the pass that names it, negative
   * for earlier. Only inside the cycle that owns it, or in an exclusion that
   * comes `every` pass of it, and never with `pass`. A pass that does not run
   * gives the end of the cycle, or its begin.
   *
   * @multipleOf 1
   */
  readonly later?: number;
}
