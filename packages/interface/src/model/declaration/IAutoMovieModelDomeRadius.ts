/**
 * Upright semi-axis in metres of a dome whose cut height is known.
 *
 * Between two latitudes a dome is `radius * (sin(to) - sin(from))` high. A
 * helmet 0.29 m high that runs from -45 to 90 degrees has a radius of 0.17 m.
 */
export interface IAutoMovieModelDomeRadius<Dimension extends string = string> {
  readonly type: "dome-radius";

  /** Positive height between the two latitudes in metres. */
  readonly height: Dimension;

  /**
   * Lower latitude in degrees, as the dome's own `latitude` states it.
   *
   * @minimum -90
   * @maximum 90
   */
  readonly from: number;

  /**
   * Upper latitude in degrees, greater than `from`.
   *
   * @minimum -90
   * @maximum 90
   */
  readonly to: number;
}
