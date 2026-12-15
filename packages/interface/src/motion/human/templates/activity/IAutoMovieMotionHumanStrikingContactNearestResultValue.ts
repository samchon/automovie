/** The `INearestResult`. */
export interface IAutoMovieMotionHumanStrikingContactNearestResultValue {
  /**
   * Name of the nearest physical shape, as supplied by the queried shape
   * collection.
   */
  name: string;
  /**
   * Signed queried-point-to-shape distance, metres; negative inside the
   * shape.
   */
  distance: number;
}
