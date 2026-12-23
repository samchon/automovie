import type { IAutoMovieStagingNumber } from "../number/IAutoMovieStagingNumber";
import type { IAutoMovieInstantReference } from "./IAutoMovieInstantReference";

/**
 * A number over time, given at moments and joined by cubics.
 *
 * Before the first key it keeps the first value, and after the last key the
 * last one.
 */
export interface IAutoMovieStagingCurve {
  /**
   * The keys. Their moments follow each other in time.
   *
   * @minItems 1
   */
  readonly keys: readonly IAutoMovieStagingCurve.IKey[];
}
export namespace IAutoMovieStagingCurve {
  /** One given value. */
  export interface IKey {
    /** When. */
    readonly at: IAutoMovieInstantReference;

    /** The value, in the unit of the field that holds the curve. */
    readonly value: IAutoMovieStagingNumber;

    /**
     * Its rate, per second. Absent, the rate that neither overshoots nor
     * undershoots the neighbouring values.
     */
    readonly rate?: IAutoMovieStagingNumber;
  }
}
