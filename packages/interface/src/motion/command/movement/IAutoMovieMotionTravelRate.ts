import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";

/** A shaft that turns on at keyed rates, such as a propeller or a rotor. */
export interface IAutoMovieMotionTravelRate {
  /** The keyed rates. */
  readonly type: "rate";

  /** The free continuous link. */
  readonly link: string;

  /**
   * The body direction its axis lies along at rest. A positive rate turns it
   * clockwise seen along this direction.
   */
  readonly axis: IAutoMovieVector3;

  /** The rates' unit: revolutions per minute or radians per second. */
  readonly unit: "rpm" | "rad/s";

  /**
   * The rates in film order.
   *
   * @minItems 1
   */
  readonly keys: readonly IAutoMovieMotionTravelRate.IKey[];

  /**
   * Seconds from one rate to the next, beginning at its key. Absent, the rate
   * changes all the way between two keys.
   */
  readonly change?: number;
}

/** Keys of {@link IAutoMovieMotionTravelRate}. */
export namespace IAutoMovieMotionTravelRate {
  /** One rate of the shaft. */
  export interface IKey {
    /**
     * The course's start, a film second, or the index of the flight leg that
     * asks for it.
     */
    readonly at: "start" | { readonly time: number } | { readonly leg: number };

    /** The rate from then on. */
    readonly rate: number;
  }
}
